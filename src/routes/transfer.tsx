import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { PageFrame } from "@/components/app/PageFrame";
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
import {
  ArrowDownToLine,
  Repeat,
  Store,
  QrCode,
  Check,
  CircleCheck,
  ChevronRight,
  BadgeCheck,
} from "lucide-react";
import { riskLanguage, TONE_CLASS } from "@/lib/status";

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
      {
        name: "description",
        content:
          "Add money, convert CCT to CCPT, or pay a verified merchant with a reviewed, confirmed transaction.",
      },
      { property: "og:title", content: "Move money — Canada Coin Token" },
      {
        property: "og:description",
        content: "A guided, reviewed way to add money, convert tokens and pay verified merchants.",
      },
    ],
  }),
  component: () => (
    <RequireAuth>
      <Transfer />
    </RequireAuth>
  ),
});

const INTENTS = [
  {
    id: "add_money" as const,
    label: "Add money",
    desc: "Fund your account with Interac e-Transfer",
    icon: ArrowDownToLine,
  },
  {
    id: "convert" as const,
    label: "Convert CCT → CCPT",
    desc: "Prepare credits for Cuban merchants",
    icon: Repeat,
  },
  {
    id: "pay" as const,
    label: "Pay a merchant",
    desc: "Buy from a verified marketplace merchant",
    icon: Store,
  },
  {
    id: "scan" as const,
    label: "Scan merchant QR",
    desc: "Pay an order with your Solana wallet",
    icon: QrCode,
  },
];

interface ProductRow {
  id: string;
  title: string;
  price_cct: number;
  merchant_id: string;
  merchants: { business_name: string; country: string; status: string } | null;
}

type QuoteToken = "CCT" | "CCPT";

interface TransactionQuote {
  quote_id: string;
  intent: "convert" | "pay";
  product_id: string | null;
  merchant_id: string | null;
  quantity: number | null;
  debit_token: QuoteToken;
  credit_token: QuoteToken;
  debit_amount: number;
  credit_amount: number;
  rate: number;
  fee: number;
  fee_token: QuoteToken;
  created_at: string;
  expires_at: string;
}

function parseTransactionQuote(value: unknown): TransactionQuote | null {
  if (!value || typeof value !== "object") return null;
  const q = value as Record<string, unknown>;
  const isToken = (v: unknown): v is QuoteToken => v === "CCT" || v === "CCPT";
  const finiteNonNegative = (v: unknown) => typeof v === "number" && Number.isFinite(v) && v >= 0;
  const finitePositive = (v: unknown) => typeof v === "number" && Number.isFinite(v) && v > 0;
  if (
    typeof q.quote_id !== "string" ||
    (q.intent !== "convert" && q.intent !== "pay") ||
    !(q.product_id === null || typeof q.product_id === "string") ||
    !(q.merchant_id === null || typeof q.merchant_id === "string") ||
    !(
      q.quantity === null ||
      (typeof q.quantity === "number" && Number.isInteger(q.quantity) && q.quantity > 0)
    ) ||
    !isToken(q.debit_token) ||
    !isToken(q.credit_token) ||
    !finitePositive(q.debit_amount) ||
    !finitePositive(q.credit_amount) ||
    !finitePositive(q.rate) ||
    !finiteNonNegative(q.fee) ||
    !isToken(q.fee_token) ||
    typeof q.created_at !== "string" ||
    typeof q.expires_at !== "string" ||
    !Number.isFinite(Date.parse(q.created_at)) ||
    !Number.isFinite(Date.parse(q.expires_at))
  )
    return null;
  return q as unknown as TransactionQuote;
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
  const [quote, setQuote] = useState<TransactionQuote | null>(null);
  const [quoteError, setQuoteError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [receipt, setReceipt] = useState<{
    title: string;
    amount: number;
    token: string;
    ref: string;
    activityId?: string;
  } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data: w } = await supabase
        .from("wallets")
        .select("id")
        .eq("user_id", user.id)
        .maybeSingle();
      if (w) {
        const { data: b } = await supabase
          .from("wallet_balances")
          .select("token,balance")
          .eq("wallet_id", w.id);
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

  const product = useMemo(
    () => products.find((p) => p.id === productId) ?? null,
    [products, productId],
  );
  const numericAmount = Number(amount) || 0;
  const payAmount = intent === "pay" ? Number(product?.price_cct ?? 0) : numericAmount;

  async function prepareServerReview() {
    setRisk(null);
    setQuote(null);
    setQuoteError(null);
    setBusy(true);
    try {
      if (intent !== "convert" && intent !== "pay")
        throw new Error("This transaction type cannot be quoted.");
      const { data: quoteData, error: quoteRpcError } = await supabase.rpc(
        "issue_transaction_quote" as never,
        {
          p_intent: intent,
          p_amount: intent === "convert" ? numericAmount : null,
          p_product_id: intent === "pay" ? (product?.id ?? null) : null,
          p_quantity: 1,
        } as never,
      );
      if (quoteRpcError) throw quoteRpcError;
      const nextQuote = parseTransactionQuote(quoteData);
      if (!nextQuote) throw new Error("The server returned an incomplete transaction quote.");
      if (nextQuote.intent !== intent)
        throw new Error("The server quote does not match the requested transaction.");
      if (Date.parse(nextQuote.expires_at) <= Date.now())
        throw new Error("The server quote expired before review.");

      if (intent === "convert") {
        if (nextQuote.product_id !== null || nextQuote.merchant_id !== null) {
          throw new Error("The conversion quote contains an unexpected merchant or product.");
        }
      } else {
        if (
          !product ||
          nextQuote.product_id !== product.id ||
          nextQuote.merchant_id !== product.merchant_id
        ) {
          throw new Error("The server quote does not match the selected merchant purchase.");
        }
      }

      if (nextQuote.debit_amount > balances[nextQuote.debit_token]) {
        throw new Error(`Insufficient ${nextQuote.debit_token} balance for the server quote.`);
      }

      setQuote(nextQuote);

      const { data: riskData, error: riskError } = await supabase.rpc("assess_transaction_risk", {
        p_transaction_type: nextQuote.intent,
        p_amount: nextQuote.debit_amount,
        p_token: nextQuote.debit_token,
        p_related_id: nextQuote.product_id ?? undefined,
        p_device: {
          browser: typeof navigator !== "undefined" ? navigator.userAgent.slice(0, 80) : null,
          new_device: "false",
        },
      } as never);
      if (riskError) throw riskError;
      setRisk(riskData as unknown as RiskOutcome);
    } catch (e) {
      const message = humanError(
        e,
        "A verified server quote is not available. Nothing can be confirmed.",
      );
      setQuote(null);
      setRisk(null);
      setQuoteError(message);
      toast.error(message);
    } finally {
      setBusy(false);
    }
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
    if (intent === "convert" && numericAmount <= 0) {
      return toast.error("Enter an amount greater than zero.");
    }
    if (intent === "pay") {
      if (!product) return toast.error("Choose what you're paying for.");
      if (!Number.isFinite(payAmount) || payAmount <= 0)
        return toast.error("This listing has no valid price.");
    }
    setStep(4);
    void prepareServerReview();
  }

  async function confirm() {
    if (!quote) {
      toast.error("A verified server quote is required before confirmation.");
      return;
    }
    if (Date.parse(quote.expires_at) <= Date.now()) {
      setQuote(null);
      setRisk(null);
      setQuoteError("This server quote expired. Request a new quote before confirming.");
      toast.error("This server quote expired. Request a new quote before confirming.");
      return;
    }
    if (!risk || risk.decision !== "allow") {
      toast.error("This transaction needs further security review before it can proceed.");
      return;
    }
    setBusy(true);
    try {
      const { data: allowed, error: rlError } = await supabase.rpc("consume_rate_limit", {
        p_action: quote.intent === "convert" ? "conversion" : "checkout",
        p_max: quote.intent === "convert" ? 10 : 15,
        p_window_seconds: 3600,
      } as never);
      if (rlError) throw rlError;
      if (allowed === false) {
        toast.error(
          "You've made a lot of attempts recently. Please wait a little while and try again.",
        );
        setBusy(false);
        return;
      }

      const { data, error } = await supabase.rpc(
        "execute_transaction_quote" as never,
        { p_quote_id: quote.quote_id } as never,
      );
      if (error) throw error;
      const result = data as unknown as { result_id?: unknown } | null;
      const resultId = typeof result?.result_id === "string" ? result.result_id : undefined;
      if (!resultId) throw new Error("The server did not return a transaction receipt.");

      if (quote.intent === "convert") {
        setReceipt({
          title: "Conversion completed",
          amount: quote.debit_amount,
          token: `${quote.debit_token} → ${quote.credit_token}`,
          ref: shortRef(resultId, "CNV"),
        });
      } else {
        setReceipt({
          title: "Payment submitted",
          amount: quote.debit_amount,
          token: quote.debit_token,
          ref: shortRef(resultId, "ORD"),
          activityId: `order_${resultId}`,
        });
      }
      setStep(6);
    } catch (e) {
      toast.error(
        humanError(e, "We couldn't complete this payment. Your balance has not changed."),
      );
    } finally {
      setBusy(false);
    }
  }

  const quotedAvailable = quote ? balances[quote.debit_token] : null;
  const riskCopy = risk ? riskLanguage(risk.decision) : null;

  return (
    <PageFrame title="Move money">
      <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:py-12">
        <header className="max-w-2xl">
          <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            Move money
          </h1>
          <p className="mt-2 text-muted-foreground">
            Every money movement is reviewed before it happens. Nothing is sent on the first click.
          </p>
        </header>

        {step === 1 ? (
          <div className="mt-8 max-w-2xl divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
            {INTENTS.map(({ id, label, desc, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setIntent(id);
                  setStep(2);
                }}
                className="flex w-full items-center gap-4 p-4 text-left transition-colors hover:bg-muted/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-muted text-foreground">
                  <Icon className="h-4.5 w-4.5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-medium text-foreground">{label}</span>
                  <span className="block text-sm text-muted-foreground">{desc}</span>
                </span>
                <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
              </button>
            ))}
          </div>
        ) : (
          <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,3fr)_2fr]">
            {/* LEFT — composer */}
            <div className="space-y-4">
              {step === 2 && (
                <Card className="p-6 sm:p-8">
                  {intent === "pay" ? (
                    <p className="text-sm text-muted-foreground">
                      The amount comes from the merchant's listed price. Continue to choose what
                      you're paying for.
                    </p>
                  ) : intent === "add_money" || intent === "scan" ? (
                    <p className="text-sm text-muted-foreground">
                      {intent === "add_money"
                        ? "You'll be taken to the Add money screen to get your transfer instructions."
                        : "Open an order to display its payment code."}
                    </p>
                  ) : (
                    <>
                      <span className="cc-label text-xs uppercase tracking-wide text-muted-foreground">
                        Amount
                      </span>
                      <div className="mt-3 flex items-baseline gap-3">
                        <input
                          id="amount"
                          inputMode="decimal"
                          value={amount}
                          onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ""))}
                          placeholder="0"
                          aria-label="Amount to convert"
                          className="cc-num w-full border-0 bg-transparent p-0 text-5xl font-semibold tracking-tight text-foreground outline-none sm:text-6xl"
                        />
                        <span className="shrink-0 text-xl font-medium text-muted-foreground">
                          CCT
                        </span>
                      </div>
                      <div className="mt-4 flex items-center justify-between gap-3">
                        <p className="text-sm text-muted-foreground">
                          Available {formatToken(balances.CCT, "CCT")}
                        </p>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setAmount(String(balances.CCT))}
                        >
                          Max
                        </Button>
                      </div>
                      <div className="mt-4 flex flex-wrap gap-2">
                        {[100, 500, 1000].map((v) => (
                          <button
                            key={v}
                            type="button"
                            onClick={() => setAmount(String(v))}
                            className={`rounded-full border px-4 py-1.5 text-sm transition-colors ${
                              amount === String(v)
                                ? "border-primary bg-primary/10 text-primary"
                                : "border-border text-muted-foreground hover:border-primary/40 hover:text-foreground"
                            }`}
                          >
                            {v.toLocaleString("en-CA")}
                          </button>
                        ))}
                      </div>
                    </>
                  )}
                  <div className="mt-6 flex gap-2">
                    <Button variant="outline" className="flex-1" onClick={() => setStep(1)}>
                      Back
                    </Button>
                    <Button className="flex-1" onClick={() => setStep(3)}>
                      Continue
                    </Button>
                  </div>
                </Card>
              )}

              {step === 3 && (
                <Card className="p-6 sm:p-8">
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
                          No merchant listings are available yet.{" "}
                          <Link to="/marketplace" search={{ q: undefined }} className="underline">
                            Browse the marketplace
                          </Link>
                          .
                        </p>
                      ) : (
                        <div className="mt-3 grid max-h-96 gap-2 overflow-y-auto pr-1">
                          {products.map((p) => (
                            <button
                              key={p.id}
                              type="button"
                              onClick={() => setProductId(p.id)}
                              className={`flex items-center justify-between gap-3 rounded-xl border p-3 text-left transition-colors ${
                                productId === p.id
                                  ? "border-primary bg-primary/5"
                                  : "border-border hover:bg-muted/60"
                              }`}
                            >
                              <span className="min-w-0">
                                <span className="block truncate font-medium text-foreground">
                                  {p.title}
                                </span>
                                <span className="flex items-center gap-1.5 truncate text-xs text-muted-foreground">
                                  {p.merchants?.business_name}
                                  <BadgeCheck className="h-3 w-3 text-success" />·{" "}
                                  {p.merchants?.country}
                                </span>
                              </span>
                              <span className="cc-num shrink-0 text-sm font-semibold">
                                {Number(p.price_cct).toLocaleString("en-CA", {
                                  maximumFractionDigits: 4,
                                })}
                                <span className="ml-1 text-xs font-normal text-muted-foreground">
                                  listed units
                                </span>
                              </span>
                            </button>
                          ))}
                        </div>
                      )}
                      <p className="mt-3 text-xs text-muted-foreground">
                        The debit token, amount, fees and recipient binding are confirmed only by
                        the server quote at review.
                      </p>
                    </>
                  ) : (
                    <div className="text-sm">
                      <div className="font-medium text-foreground">Where it goes</div>
                      <p className="mt-1 text-muted-foreground">
                        {intent === "convert"
                          ? "Converted credits land in your own CCPT balance, ready to spend with Cuban merchants."
                          : "This action continues on a dedicated screen."}
                      </p>
                    </div>
                  )}
                  <div className="mt-6 flex gap-2">
                    <Button variant="outline" className="flex-1" onClick={() => setStep(2)}>
                      Back
                    </Button>
                    <Button className="flex-1" onClick={goToReview}>
                      Review
                    </Button>
                  </div>
                </Card>
              )}

              {(step === 4 || step === 5) && intent && !quote && (
                <Card className="p-6 sm:p-8">
                  <h2 className="text-lg font-semibold text-foreground">
                    Verified server quote required
                  </h2>
                  <p
                    role={quoteError ? "alert" : undefined}
                    className="mt-2 text-sm text-muted-foreground"
                  >
                    {busy
                      ? "Requesting current amount, token, rate, fees and expiry from the server…"
                      : (quoteError ??
                        "No authoritative quote is available. Confirmation remains blocked.")}
                  </p>
                  <div className="mt-6 flex gap-2">
                    <Button
                      variant="outline"
                      className="flex-1"
                      disabled={busy}
                      onClick={() => {
                        setQuote(null);
                        setRisk(null);
                        setQuoteError(null);
                        setStep(3);
                      }}
                    >
                      Back
                    </Button>
                    <Button
                      className="flex-1"
                      disabled={busy}
                      onClick={() => void prepareServerReview()}
                    >
                      {busy ? "Requesting…" : "Retry quote"}
                    </Button>
                  </div>
                </Card>
              )}

              {(step === 4 || step === 5) && intent && quote && (
                <TransactionReview
                  title={
                    quote.intent === "convert"
                      ? "Convert CCT to CCPT"
                      : `Pay ${product?.merchants?.business_name ?? "verified merchant"}`
                  }
                  risk={risk}
                  busy={busy}
                  confirmLabel={
                    quote.intent === "convert" ? "Confirm conversion" : "Confirm payment"
                  }
                  details={{
                    youSend: { amount: quote.debit_amount, token: quote.debit_token },
                    theyReceive: { amount: quote.credit_amount, token: quote.credit_token },
                    counterparty:
                      quote.intent === "pay" ? product?.merchants?.business_name : undefined,
                    counterpartyVerified: quote.intent === "pay",
                    rate: `${quote.rate} ${quote.credit_token} per ${quote.debit_token}`,
                    fee: `${quote.fee} ${quote.fee_token}`,
                    reference: shortRef(quote.quote_id, quote.intent === "convert" ? "CNV" : "PAY"),
                    method: quote.intent === "pay" ? "Platform balance" : "Internal conversion",
                    expiresAt: quote.expires_at,
                  }}
                  onBack={() => {
                    setQuote(null);
                    setRisk(null);
                    setQuoteError(null);
                    setStep(3);
                  }}
                  onConfirm={confirm}
                />
              )}

              {step === 6 && receipt && (
                <Card className="p-8 text-center">
                  <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-success/10 ring-8 ring-success/5">
                    <CircleCheck className="h-8 w-8 text-success" />
                  </div>
                  <h2 className="mt-5 text-xl font-semibold text-foreground">{receipt.title}</h2>
                  <p className="cc-num mt-1 text-3xl font-semibold text-foreground">
                    {formatToken(receipt.amount, receipt.token)}
                  </p>
                  {product?.merchants?.business_name && intent === "pay" && (
                    <p className="mt-1 text-sm text-muted-foreground">
                      {product.merchants.business_name}
                    </p>
                  )}
                  <p className="mt-1 text-sm text-muted-foreground">
                    Today ·{" "}
                    {new Date().toLocaleTimeString("en-CA", { hour: "2-digit", minute: "2-digit" })}
                  </p>
                  <p className="mt-2 font-mono text-xs text-muted-foreground">
                    Reference {receipt.ref}
                  </p>
                  <div className="mt-6 flex flex-col gap-2 sm:flex-row">
                    <Button variant="outline" className="flex-1" asChild>
                      <Link to="/activity">View receipt</Link>
                    </Button>
                    <Button className="flex-1" asChild>
                      <Link to="/dashboard">Done</Link>
                    </Button>
                  </div>
                </Card>
              )}
            </div>

            {/* RIGHT — sticky summary */}
            {step < 6 && (
              <div className="lg:sticky lg:top-24 lg:self-start">
                <Card className="p-6">
                  <span className="cc-label text-xs uppercase tracking-wide text-muted-foreground">
                    Summary
                  </span>
                  <dl className="mt-4 space-y-4 text-sm">
                    <div className="flex items-baseline justify-between gap-4">
                      <dt className="text-muted-foreground">You send</dt>
                      <dd className="cc-num text-2xl font-semibold text-foreground">
                        {quote
                          ? formatToken(quote.debit_amount, quote.debit_token)
                          : "Server quote pending"}
                      </dd>
                    </div>
                    {intent === "pay" && (
                      <div className="flex items-baseline justify-between gap-4">
                        <dt className="text-muted-foreground">Recipient</dt>
                        <dd className="flex items-center gap-1.5 text-right font-medium text-foreground">
                          {quote && product?.merchants?.business_name
                            ? product.merchants.business_name
                            : "Server quote pending"}
                          {quote && product && <BadgeCheck className="h-4 w-4 text-success" />}
                        </dd>
                      </div>
                    )}
                    {intent === "convert" && (
                      <div className="flex items-baseline justify-between gap-4">
                        <dt className="text-muted-foreground">You receive</dt>
                        <dd className="cc-num font-medium text-foreground">
                          {quote
                            ? formatToken(quote.credit_amount, quote.credit_token)
                            : "Server quote pending"}
                        </dd>
                      </div>
                    )}
                    <div className="flex items-baseline justify-between gap-4">
                      <dt className="text-muted-foreground">Rate</dt>
                      <dd className="text-foreground">
                        {quote
                          ? `${quote.rate} ${quote.credit_token} per ${quote.debit_token}`
                          : "Not confirmed"}
                      </dd>
                    </div>
                    <div className="flex items-baseline justify-between gap-4">
                      <dt className="text-muted-foreground">Fees</dt>
                      <dd className="text-foreground">
                        {quote ? `${quote.fee} ${quote.fee_token}` : "Not confirmed"}
                      </dd>
                    </div>
                    <div className="flex items-baseline justify-between gap-4 border-t border-border pt-4">
                      <dt className="text-muted-foreground">Available after</dt>
                      <dd className="cc-num font-semibold text-foreground">
                        {quote && quotedAvailable !== null
                          ? formatToken(
                              Math.max(
                                quotedAvailable -
                                  quote.debit_amount -
                                  (quote.fee_token === quote.debit_token ? quote.fee : 0),
                                0,
                              ),
                              quote.debit_token,
                            )
                          : "Not confirmed"}
                      </dd>
                    </div>
                    <div className="flex items-baseline justify-between gap-4">
                      <dt className="text-muted-foreground">Reference</dt>
                      <dd className="font-mono text-xs text-muted-foreground">
                        {quote
                          ? shortRef(quote.quote_id, quote.intent === "convert" ? "CNV" : "PAY")
                          : "Pending quote"}
                      </dd>
                    </div>
                  </dl>

                  {riskCopy && (
                    <div className={`mt-5 rounded-xl p-3 text-sm ${TONE_CLASS[riskCopy.tone]}`}>
                      <div className="font-medium">{riskCopy.label}</div>
                      <p className="mt-0.5 text-xs opacity-90">{riskCopy.body}</p>
                    </div>
                  )}

                  <p className="mt-5 flex items-start gap-2 text-xs text-muted-foreground">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    Amounts, balances and permissions are always verified on our servers.
                  </p>
                </Card>
              </div>
            )}
          </div>
        )}
      </div>
    </PageFrame>
  );
}
