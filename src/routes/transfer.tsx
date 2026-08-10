import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { SiteLayout } from "@/components/SiteLayout";
import { RequireAuth } from "@/components/RequireAuth";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { TransactionReview, type RiskOutcome } from "@/components/TransactionReview";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { formatToken, humanError, shortRef } from "@/lib/money";
import { toast } from "sonner";
import { ArrowDownToLine, Repeat, Store, QrCode, Check, CircleCheck } from "lucide-react";

type Intent = "add_money" | "convert" | "pay" | "scan";

interface Search {
  intent?: Intent;
  amount?: number;
  productId?: string;
}

export const Route = createFileRoute("/transfer")({
  validateSearch: (search: Record<string, unknown>): Search => ({
    intent: (["add_money", "convert", "pay", "scan"] as const).includes(search["intent"] as Intent)
      ? (search["intent"] as Intent)
      : undefined,
    amount: Number(search["amount"]) > 0 ? Number(search["amount"]) : undefined,
    productId: typeof search["productId"] === "string" ? search["productId"] : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Move money — Canada Coin Token" },
      { name: "description", content: "Add money, convert CCT to CCPT, or pay a verified merchant with a reviewed, confirmed transaction." },
      { property: "og:title", content: "Move money — Canada Coin Token" },
      { property: "og:description", content: "A guided, reviewed way to add money, convert tokens and pay verified merchants." },
    ],
  }),
  component: () => (
    <RequireAuth>
      <Transfer />
    </RequireAuth>
  ),
});

const INTENTS = [
  { id: "add_money" as const, label: "Add money", desc: "Fund your account with Interac e-Transfer", icon: ArrowDownToLine },
  { id: "convert" as const, label: "Convert CCT → CCPT", desc: "Prepare credits for Cuban merchants", icon: Repeat },
  { id: "pay" as const, label: "Pay a merchant", desc: "Buy from a verified marketplace merchant", icon: Store },
  { id: "scan" as const, label: "Scan merchant QR", desc: "Pay an order with your Solana wallet", icon: QrCode },
];

interface ProductRow {
  id: string;
  title: string;
  price_cct: number;
  merchant_id: string;
  merchants: { business_name: string; country: string; status: string } | null;
}

function Transfer() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const search = Route.useSearch();

  const [step, setStep] = useState(search.intent ? 2 : 1);
  const [intent, setIntent] = useState<Intent | null>(search.intent ?? null);
  const [amount, setAmount] = useState<string>(search.amount ? String(search.amount) : "");
  const [productId, setProductId] = useState<string | null>(search.productId ?? null);
  const [products, setProducts] = useState<ProductRow[]>([]);
  const [balances, setBalances] = useState<{ CCT: number; CCPT: number }>({ CCT: 0, CCPT: 0 });
  const [risk, setRisk] = useState<RiskOutcome | null>(null);
  const [busy, setBusy] = useState(false);
  const [stepUpAck, setStepUpAck] = useState(false);
  const [receipt, setReceipt] = useState<{ title: string; amount: number; token: string; ref: string; activityId?: string } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data: w } = await supabase.from("wallets").select("id").eq("user_id", user.id).maybeSingle();
      if (w) {
        const { data: b } = await supabase.from("wallet_balances").select("token,balance").eq("wallet_id", w.id);
        const next = { CCT: 0, CCPT: 0 };
        b?.forEach((row) => {
          if (row.token === "CCT") next.CCT = Number(row.balance);
          if (row.token === "CCPT") next.CCPT = Number(row.balance);
        });
        setBalances(next);
      }
      const { data: p } = await supabase
        .from("products")
        .select("id,title,price_cct,merchant_id,merchants!inner(business_name,country,status)")
        .eq("active", true)
        .eq("merchants.status", "approved")
        .order("created_at", { ascending: false })
        .limit(40);
      setProducts((p as unknown as ProductRow[]) ?? []);
      setLoading(false);
    })();
  }, [user]);

  const product = useMemo(() => products.find((p) => p.id === productId) ?? null, [products, productId]);
  const numericAmount = Number(amount) || 0;
  const payAmount = intent === "pay" ? Number(product?.price_cct ?? 0) : numericAmount;

  async function runRiskCheck() {
    setRisk(null);
    setStepUpAck(false);
    const token = intent === "pay" ? "CCPT" : "CCT";
    const { data, error } = await supabase.rpc("assess_transaction_risk", {
      p_transaction_type: intent ?? "unknown",
      p_amount: payAmount,
      p_token: token,
      p_related_id: productId ?? undefined,
      p_device: {
        browser: typeof navigator !== "undefined" ? navigator.userAgent.slice(0, 80) : null,
        new_device: "false",
      },
    } as never);
    if (error) {
      toast.error(humanError(error, "We couldn't run our security checks. Please try again."));
      return;
    }
    setRisk(data as unknown as RiskOutcome);
  }

  function goToReview() {
    if (intent === "add_money") {
      navigate({ to: "/buy" });
      return;
    }
    if (intent === "scan") {
      navigate({ to: "/orders" });
      return;
    }
    if (intent === "convert") {
      if (numericAmount <= 0) return toast.error("Enter an amount greater than zero.");
      if (numericAmount > balances.CCT) return toast.error("That's more than your available CCT balance.");
    }
    if (intent === "pay" && !product) return toast.error("Choose what you're paying for.");
    setStep(4);
    void runRiskCheck();
  }

  async function confirm() {
    if (!risk || risk.decision === "block" || risk.decision === "manual_review") return;
    if (risk.decision === "step_up" && !stepUpAck) {
      toast.error("Please complete the extra confirmation first.");
      return;
    }
    setBusy(true);
    try {
      const { data: allowed, error: rlError } = await supabase.rpc("consume_rate_limit", {
        p_action: intent === "convert" ? "conversion" : "checkout",
        p_max: intent === "convert" ? 10 : 15,
        p_window_seconds: 3600,
      } as never);
      if (rlError) throw rlError;
      if (allowed === false) {
        toast.error("You've made a lot of attempts recently. Please wait a little while and try again.");
        setBusy(false);
        return;
      }

      if (intent === "convert") {
        const key = `conv-${user!.id}-${Math.round(numericAmount * 100)}-${Date.now()}`;
        const { error } = await supabase.rpc("convert_cct_to_ccpt", {
          p_amount: numericAmount,
          p_idempotency_key: key,
        });
        if (error) throw error;
        setReceipt({ title: "Conversion completed", amount: numericAmount, token: "CCT → CCPT", ref: shortRef(key, "CNV") });
      } else if (intent === "pay" && product) {
        const { data, error } = await supabase.rpc("purchase_product", {
          p_product_id: product.id,
          p_quantity: 1,
          p_token: "CCPT",
        } as never);
        if (error) throw error;
        const orderId = typeof data === "string" ? data : undefined;
        setReceipt({
          title: "Payment submitted",
          amount: Number(product.price_cct),
          token: "CCPT",
          ref: shortRef(orderId, "ORD"),
          activityId: orderId ? `order_${orderId}` : undefined,
        });
      }
      setStep(6);
    } catch (e) {
      toast.error(humanError(e, "We couldn't complete this payment. Your balance has not changed."));
    } finally {
      setBusy(false);
    }
  }

  const stepLabels = ["Action", "Amount", "Details", "Review", "Confirm", "Receipt"];

  return (
    <SiteLayout>
      <div className="container mx-auto max-w-2xl px-4 py-8 sm:py-12">
        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">Move money</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Every money movement is reviewed before it happens. Nothing is sent on the first click.
        </p>

        <ol className="mt-6 flex items-center gap-1.5" aria-label="Progress">
          {stepLabels.map((label, i) => (
            <li key={label} className="flex-1">
              <div
                className={`h-1.5 rounded-full ${i + 1 <= step ? "bg-primary" : "bg-surface-2"}`}
                aria-current={i + 1 === step ? "step" : undefined}
              />
              <span className="mt-1.5 hidden text-[10px] font-medium text-muted-foreground sm:block">{label}</span>
            </li>
          ))}
        </ol>

        <div className="mt-6 space-y-4">
          {step === 1 && (
            <div className="grid gap-3">
              {INTENTS.map(({ id, label, desc, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setIntent(id);
                    setStep(2);
                  }}
                  className="cc-hairline flex items-center gap-4 rounded-2xl border bg-card p-4 text-left transition-colors hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-surface-2 text-foreground">
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="min-w-0">
                    <span className="block font-semibold text-foreground">{label}</span>
                    <span className="block text-sm text-muted-foreground">{desc}</span>
                  </span>
                </button>
              ))}
            </div>
          )}

          {step === 2 && (
            <Card className="p-5">
              {intent === "pay" ? (
                <p className="text-sm text-muted-foreground">
                  The amount comes from the merchant's listed price. Continue to choose what you're paying for.
                </p>
              ) : intent === "add_money" || intent === "scan" ? (
                <p className="text-sm text-muted-foreground">
                  {intent === "add_money"
                    ? "You'll be taken to the deposit screen to create an Interac e-Transfer reference."
                    : "Open an order to display its payment QR code."}
                </p>
              ) : (
                <>
                  <Label htmlFor="amount">Amount to convert</Label>
                  <div className="mt-2 flex items-center gap-2">
                    <Input
                      id="amount"
                      inputMode="decimal"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      placeholder="0.00"
                      className="h-14 text-2xl font-semibold tabular-nums"
                    />
                    <Badge variant="outline" className="h-9 px-3">CCT</Badge>
                  </div>
                  <p className="mt-2 text-xs text-muted-foreground">
                    Available {formatToken(balances.CCT, "CCT")}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {[100, 500, 1000].map((v) => (
                      <Button key={v} type="button" variant="outline" size="sm" onClick={() => setAmount(String(v))}>
                        {v.toLocaleString("en-CA")}
                      </Button>
                    ))}
                    <Button type="button" variant="outline" size="sm" onClick={() => setAmount(String(balances.CCT))}>
                      Max
                    </Button>
                  </div>
                </>
              )}
              <div className="mt-5 flex gap-2">
                <Button variant="outline" className="flex-1" onClick={() => setStep(1)}>Back</Button>
                <Button className="flex-1" onClick={() => setStep(3)}>Continue</Button>
              </div>
            </Card>
          )}

          {step === 3 && (
            <Card className="p-5">
              {intent === "pay" ? (
                <>
                  <Label>Choose what you're paying for</Label>
                  {loading ? (
                    <div className="mt-3 space-y-2">
                      <Skeleton className="h-16 w-full" />
                      <Skeleton className="h-16 w-full" />
                    </div>
                  ) : products.length === 0 ? (
                    <p className="mt-3 text-sm text-muted-foreground">
                      No merchant listings are available yet. <Link to="/marketplace" search={{ q: undefined }} className="underline">Browse the marketplace</Link>.
                    </p>
                  ) : (
                    <div className="mt-3 grid max-h-80 gap-2 overflow-y-auto pr-1">
                      {products.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => setProductId(p.id)}
                          className={`cc-hairline flex items-center justify-between gap-3 rounded-xl border p-3 text-left transition-colors ${
                            productId === p.id ? "border-primary bg-surface-2" : "hover:bg-surface-2"
                          }`}
                        >
                          <span className="min-w-0">
                            <span className="block truncate font-medium text-foreground">{p.title}</span>
                            <span className="block truncate text-xs text-muted-foreground">
                              {p.merchants?.business_name} · {p.merchants?.country}
                            </span>
                          </span>
                          <span className="shrink-0 text-sm font-semibold tabular-nums">
                            {formatToken(p.price_cct, "CCPT")}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                  <p className="mt-3 text-xs text-muted-foreground">
                    Available {formatToken(balances.CCPT, "CCPT")}
                  </p>
                </>
              ) : (
                <div className="text-sm">
                  <div className="font-medium text-foreground">Destination</div>
                  <p className="mt-1 text-muted-foreground">
                    {intent === "convert"
                      ? "Converted credits land in your own CCPT balance, ready to spend with Cuban merchants."
                      : "This action continues on a dedicated screen."}
                  </p>
                </div>
              )}
              <div className="mt-5 flex gap-2">
                <Button variant="outline" className="flex-1" onClick={() => setStep(2)}>Back</Button>
                <Button className="flex-1" onClick={goToReview}>Review</Button>
              </div>
            </Card>
          )}

          {(step === 4 || step === 5) && intent && (
            <TransactionReview
              title={intent === "convert" ? "Convert CCT to CCPT" : `Pay ${product?.merchants?.business_name ?? "merchant"}`}
              risk={risk}
              busy={busy}
              confirmLabel={intent === "convert" ? "Confirm conversion" : "Confirm payment"}
              details={{
                youSend: { amount: payAmount, token: intent === "convert" ? "CCT" : "CCPT" },
                theyReceive: { amount: payAmount, token: intent === "convert" ? "CCPT" : "CCPT" },
                counterparty: intent === "pay" ? product?.merchants?.business_name : undefined,
                counterpartyVerified: intent === "pay",
                reference: shortRef(productId ?? user?.id, intent === "convert" ? "CNV" : "PAY"),
                method: intent === "pay" ? "Platform balance" : "Internal conversion",
              }}
              onBack={() => setStep(3)}
              onConfirm={confirm}
              stepUpSlot={
                <label className="flex cursor-pointer items-start gap-3 rounded-xl border bg-surface p-3 text-sm">
                  <input
                    type="checkbox"
                    checked={stepUpAck}
                    onChange={(e) => setStepUpAck(e.target.checked)}
                    className="mt-0.5 h-4 w-4"
                  />
                  <span className="text-muted-foreground">
                    I confirm I recognise this transaction and want to continue. Extra confirmation is required because of
                    the checks above.
                  </span>
                </label>
              }
            />
          )}

          {step === 6 && receipt && (
            <Card className="p-8 text-center">
              <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40">
                <CircleCheck className="h-7 w-7" />
              </div>
              <h2 className="mt-4 text-xl font-bold text-foreground">{receipt.title}</h2>
              <p className="mt-1 text-2xl font-bold tabular-nums text-foreground">
                {formatToken(receipt.amount, receipt.token)}
              </p>
              <p className="mt-2 font-mono text-xs text-muted-foreground">{receipt.ref}</p>
              <div className="mt-6 flex flex-col gap-2 sm:flex-row">
                <Button variant="outline" className="flex-1" asChild>
                  <Link to="/activity">View activity</Link>
                </Button>
                <Button className="flex-1" asChild>
                  <Link to="/dashboard">Done</Link>
                </Button>
              </div>
            </Card>
          )}
        </div>

        {step < 4 && (
          <p className="mt-6 flex items-center gap-2 text-xs text-muted-foreground">
            <Check className="h-3.5 w-3.5" /> Amounts, balances and permissions are always verified on our servers.
          </p>
        )}
      </div>
    </SiteLayout>
  );
}
