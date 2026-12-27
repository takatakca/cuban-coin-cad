import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { PageFrame } from "@/components/app/PageFrame";
import { LegalDisclaimer } from "@/components/LegalDisclaimer";
import { RequireAuth } from "@/components/RequireAuth";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAuth } from "@/lib/auth";
import { loadPilotSettings } from "@/lib/pilot";
import { supabase } from "@/integrations/supabase/client";
import { formatFiat, formatToken, humanError } from "@/lib/money";
import { depositStatus, DEPOSIT_STEPS, depositStepIndex, TONE_CLASS } from "@/lib/status";
import { toast } from "sonner";
import { Check, Copy, Paperclip, ShieldAlert, ShieldCheck } from "lucide-react";

export const Route = createFileRoute("/buy")({
  head: () => ({
    meta: [
      { title: "Add money — Canada Coin Token" },
      {
        name: "description",
        content:
          "Fund your Canada Coin account by Interac e-Transfer and receive CCT at the posted rate.",
      },
      { property: "og:title", content: "Add money — Canada Coin Token" },
      {
        property: "og:description",
        content:
          "Fund your Canada Coin account by Interac e-Transfer and receive CCT at the posted rate.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => (
    <RequireAuth>
      <AddMoney />
    </RequireAuth>
  ),
});

const FALLBACK_RATES: Record<string, number> = { CAD: 280, USD: 310, EUR: 320 };
const STARTER_LIMIT = 100;
const QUICK = [25, 50, 100, 250, 500];

const PROVIDER_LABEL: Record<string, { name: string; blurb: string }> = {
  interac_manual: {
    name: "Interac e-Transfer",
    blurb: "Send from any Canadian bank. Matched by reference.",
  },
  interac_business: { name: "Interac for Business", blurb: "Automated bank confirmation." },
  stripe_onramp: { name: "Card payment", blurb: "Pay by debit or credit card." },
  moonpay: { name: "MoonPay", blurb: "Third-party funding partner." },
  paypal_pending: { name: "PayPal", blurb: "Funding through PayPal." },
};

function genRef() {
  const d = new Date();
  const ymd = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  // Cryptographically random reference; avoid predictable Math.random() values.
  const rand = crypto.randomUUID().replaceAll("-", "").slice(0, 12).toUpperCase();
  return `CCT-${ymd}-${rand}`;
}

function AddMoney() {
  const { user } = useAuth();
  const [currency, setCurrency] = useState("CAD");
  const [amount, setAmount] = useState("100");
  const [senderName, setSenderName] = useState("");
  const [senderEmail, setSenderEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [deposit, setDeposit] = useState<any>(null);
  const [kyc, setKyc] = useState<any>(null);
  const [limits, setLimits] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [pendingCount, setPendingCount] = useState(0);
  const [rates, setRates] = useState<Record<string, number>>(FALLBACK_RATES);
  const [providers, setProviders] = useState<{ provider_name: string; status: string }[]>([]);

  const rate = rates[currency] ?? FALLBACK_RATES[currency] ?? 0;
  const fiat = parseFloat(amount || "0") || 0;
  const cctAmount = fiat * rate;

  useEffect(() => {
    if (!user) return;
    (async () => {
      const [{ data: k }, { data: l }, { data: p }, { count }, { data: r }, { data: pv }] =
        await Promise.all([
          supabase
            .from("kyc_cases")
            .select("status,risk_level,rejection_reason")
            .eq("user_id", user.id)
            .maybeSingle(),
          supabase.from("user_limits").select("*").eq("user_id", user.id).maybeSingle(),
          supabase
            .from("profiles")
            .select("phone_verified,email_verified")
            .eq("id", user.id)
            .maybeSingle(),
          supabase
            .from("fiat_deposits")
            .select("id", { count: "exact", head: true })
            .eq("user_id", user.id)
            .neq("status", "confirmed"),
          supabase
            .from("exchange_rates")
            .select("fiat_currency,rate,token,active")
            .eq("token", "CCT")
            .eq("active", true),
          supabase.from("payment_providers").select("provider_name,status"),
        ]);
      setKyc(k);
      setLimits(l);
      setProfile(p);
      setPendingCount(count ?? 0);
      if (r?.length) {
        const map: Record<string, number> = {};
        for (const row of r) map[row.fiat_currency] = Number(row.rate);
        setRates((prev) => ({ ...prev, ...map }));
      }
      setProviders(pv ?? []);
      if (user.email) setSenderEmail(user.email);
    })();
  }, [user]);

  const activeProviders = useMemo(
    () => providers.filter((p) => p.status === "active"),
    [providers],
  );

  const blocked = kyc?.risk_level === "blocked";
  const approved = kyc?.status === "approved";
  const pending = kyc?.status === "pending" || kyc?.status === "in_review";
  const emailVerified = !!profile?.email_verified || !!user?.email_confirmed_at;
  const phoneVerified = !!profile?.phone_verified;
  const effectiveSingleLimit = approved
    ? Number(limits?.single_transaction_limit ?? 2500)
    : STARTER_LIMIT;

  async function logFraud(eventType: string, severity: "low" | "medium" | "high", metadata: any) {
    if (!user) return;
    await supabase
      .from("fraud_events")
      .insert({ user_id: user.id, event_type: eventType, severity, metadata });
  }

  async function handleCreate() {
    if (!user) return;
    const ps = await loadPilotSettings(true);
    if (ps.pilot_mode_enabled && !ps.pilot_deposits_enabled) {
      return toast.error("Adding money is paused right now.");
    }
    if (blocked) {
      await logFraud("blocked_deposit_attempt", "high", { amount, currency });
      return toast.error("Your account is restricted.");
    }
    if (pendingCount >= 5) {
      await logFraud("too_many_pending_deposits", "medium", { pendingCount });
      return toast.error("You already have transfers waiting. Finish those first.");
    }
    if (!fiat || fiat <= 0) return toast.error("Enter an amount greater than 0");
    if (fiat > STARTER_LIMIT && (!emailVerified || !phoneVerified)) {
      await logFraud("unverified_large_deposit", "medium", {
        amount,
        emailVerified,
        phoneVerified,
      });
      return toast.error("Confirm your email and phone to add more than the starter amount.");
    }
    if (fiat > effectiveSingleLimit) {
      await logFraud("over_limit_deposit", "medium", { amount, limit: effectiveSingleLimit });
      return toast.error(
        `Your limit right now is ${formatFiat(effectiveSingleLimit, currency)} per transfer.`,
      );
    }
    setSubmitting(true);
    const reference = genRef();
    const { data, error } = await supabase
      .from("fiat_deposits")
      .insert({
        user_id: user.id,
        fiat_currency: currency,
        fiat_amount: fiat,
        token: "CCT",
        token_amount: cctAmount,
        method: "interac",
        status: "awaiting_payment",
        reference_code: reference,
        exchange_rate: rate,
        sender_name: senderName || null,
        sender_email: senderEmail || null,
      })
      .select()
      .single();
    setSubmitting(false);
    if (error) return toast.error(humanError(error));
    await supabase.rpc("create_notification", {
      p_user_id: user.id,
      p_title: "Transfer instructions ready",
      p_message: `Send ${formatFiat(fiat, currency)} with the reference ${reference}.`,
      p_type: "info",
    });
    setDeposit(data);
  }

  return (
    <PageFrame title="Add money">
      <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:py-12">
        <header className="max-w-2xl">
          <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            Add money
          </h1>
          <p className="mt-2 text-muted-foreground">
            Fund your Canada Coin account using an available payment method.
          </p>
        </header>

        {blocked && (
          <Card className="mt-6 flex items-start gap-3 border-destructive/40 bg-destructive/10 p-4">
            <ShieldAlert className="mt-0.5 h-5 w-5 text-destructive" />
            <div className="text-sm">
              <div className="font-semibold text-destructive">Account restricted</div>
              <div className="text-muted-foreground">
                Contact support so we can help you resolve this.
              </div>
            </div>
          </Card>
        )}

        <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
          {/* LEFT — composer */}
          <div className="space-y-6">
            <Card className="p-6 sm:p-8">
              <div className="flex items-center justify-between gap-4">
                <span className="cc-label text-xs uppercase tracking-wide text-muted-foreground">
                  Amount
                </span>
                <Select value={currency} onValueChange={setCurrency}>
                  <SelectTrigger className="h-9 w-[130px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.keys(rates).map((c) => (
                      <SelectItem key={c} value={c}>
                        {c}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="mt-4 flex items-baseline gap-2">
                <span className="text-3xl font-semibold text-muted-foreground">
                  {currency === "CAD" ? "C$" : currency === "USD" ? "$" : "€"}
                </span>
                <input
                  inputMode="decimal"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ""))}
                  className="cc-num w-full border-0 bg-transparent p-0 text-5xl font-semibold tracking-tight text-foreground outline-none focus:ring-0 sm:text-6xl"
                  aria-label={`Amount in ${currency}`}
                />
              </div>

              <div className="mt-5 flex flex-wrap gap-2">
                {QUICK.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => setAmount(String(q))}
                    className={`rounded-full border px-4 py-1.5 text-sm transition-colors ${
                      amount === String(q)
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-border text-muted-foreground hover:border-primary/40 hover:text-foreground"
                    }`}
                  >
                    {q}
                  </button>
                ))}
              </div>

              <p className="mt-4 text-xs text-muted-foreground">
                Your limit right now is {formatFiat(effectiveSingleLimit, currency)} per transfer.
                {!approved && (
                  <>
                    {" "}
                    <Link
                      to="/kyc"
                      className="font-medium text-primary underline-offset-4 hover:underline"
                    >
                      Confirm your identity
                    </Link>{" "}
                    to raise it.
                  </>
                )}
              </p>
            </Card>

            <Card className="p-6 sm:p-8">
              <span className="cc-label text-xs uppercase tracking-wide text-muted-foreground">
                Funding method
              </span>
              <div className="mt-4 space-y-3">
                {activeProviders.length === 0 && (
                  <div className="rounded-lg border border-dashed border-border p-4 text-sm text-muted-foreground">
                    No funding methods are available right now. Please check back shortly.
                  </div>
                )}
                {activeProviders.map((p) => {
                  const meta = PROVIDER_LABEL[p.provider_name] ?? {
                    name: p.provider_name,
                    blurb: "",
                  };
                  return (
                    <div
                      key={p.provider_name}
                      className="flex items-center justify-between gap-4 rounded-xl border border-primary/40 bg-primary/5 p-4"
                    >
                      <div>
                        <div className="font-medium text-foreground">{meta.name}</div>
                        <div className="text-xs text-muted-foreground">{meta.blurb}</div>
                      </div>
                      <Badge className={TONE_CLASS.ok + " border-0"}>Available</Badge>
                    </div>
                  );
                })}
              </div>

              <div className="mt-6 grid gap-4 sm:grid-cols-2">
                <div>
                  <Label>Name on your transfer</Label>
                  <Input
                    className="mt-1.5"
                    value={senderName}
                    onChange={(e) => setSenderName(e.target.value)}
                    placeholder="Your full legal name"
                  />
                </div>
                <div>
                  <Label>Email on your transfer</Label>
                  <Input
                    className="mt-1.5"
                    type="email"
                    value={senderEmail}
                    onChange={(e) => setSenderEmail(e.target.value)}
                  />
                </div>
              </div>
            </Card>

            {(!emailVerified || !phoneVerified) && !blocked && (
              <Card className="border-warning/40 bg-warning/10 p-4 text-sm">
                <div className="font-medium text-foreground">
                  Confirm your details to add larger amounts
                </div>
                <div className="mt-1 text-muted-foreground">
                  {!emailVerified && <span>Your email isn't confirmed yet. </span>}
                  {!phoneVerified && (
                    <>
                      Your phone isn't confirmed yet.{" "}
                      <Link
                        to="/verify-phone"
                        className="font-medium text-primary underline-offset-4 hover:underline"
                      >
                        Confirm phone
                      </Link>
                      .
                    </>
                  )}
                </div>
              </Card>
            )}
            {pendingCount >= 5 && (
              <Card className="border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive">
                You have {pendingCount} transfers still waiting. Finish those before starting
                another.
              </Card>
            )}

            <LegalDisclaimer variant="compact" />
          </div>

          {/* RIGHT — summary */}
          <div className="lg:sticky lg:top-24 lg:self-start">
            <Card className="p-6">
              <span className="cc-label text-xs uppercase tracking-wide text-muted-foreground">
                Summary
              </span>
              <dl className="mt-4 space-y-4 text-sm">
                <div className="flex items-baseline justify-between gap-4">
                  <dt className="text-muted-foreground">You add</dt>
                  <dd className="cc-num text-lg font-semibold text-foreground">
                    {formatFiat(fiat, currency)}
                  </dd>
                </div>
                <div className="flex items-baseline justify-between gap-4">
                  <dt className="text-muted-foreground">You receive</dt>
                  <dd className="cc-num text-2xl font-semibold text-foreground">
                    {formatToken(cctAmount, "CCT")}
                  </dd>
                </div>
                <div className="flex items-baseline justify-between gap-4 border-t border-border pt-4">
                  <dt className="text-muted-foreground">Rate</dt>
                  <dd className="text-foreground">
                    {currency === "CAD" ? "C$1" : `1 ${currency}`} = {formatToken(rate)} CCT
                  </dd>
                </div>
                <div className="flex items-baseline justify-between gap-4">
                  <dt className="text-muted-foreground">Fee</dt>
                  <dd className="text-foreground">None</dd>
                </div>
              </dl>

              <Button
                className="mt-6 w-full"
                size="lg"
                onClick={handleCreate}
                disabled={submitting || blocked || activeProviders.length === 0}
              >
                {submitting ? "Preparing…" : "Continue"}
              </Button>
              <p className="mt-3 flex items-start gap-2 text-xs text-muted-foreground">
                <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-success" />
                We'll show you exactly what to send. Nothing is charged automatically.
              </p>
            </Card>
          </div>
        </div>
      </div>

      <InstructionsOverlay deposit={deposit} onClose={() => setDeposit(null)} />
    </PageFrame>
  );
}

function InstructionsOverlay({ deposit, onClose }: { deposit: any; onClose: () => void }) {
  const status = depositStatus(deposit?.status);
  const step = depositStepIndex(deposit?.status);
  return (
    <Dialog
      open={!!deposit}
      onOpenChange={(o) => {
        if (!o) onClose();
      }}
    >
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        {deposit && (
          <>
            <DialogHeader>
              <DialogTitle>Send your transfer</DialogTitle>
              <DialogDescription>
                Use the exact reference so your transfer can be matched automatically.
              </DialogDescription>
            </DialogHeader>

            <div className="flex items-center gap-2">
              <Badge className={TONE_CLASS[status.tone] + " border-0"}>{status.label}</Badge>
              <span className="text-xs text-muted-foreground">{status.help}</span>
            </div>

            <div className="flex gap-1.5">
              {DEPOSIT_STEPS.map((s, i) => (
                <div
                  key={s}
                  className={`h-1 flex-1 rounded-full ${i <= step ? "bg-primary" : "bg-muted"}`}
                />
              ))}
            </div>

            <div className="space-y-3 rounded-xl border border-border bg-muted/40 p-5 text-sm">
              <Row
                label="Send exactly"
                value={formatFiat(deposit.fiat_amount, deposit.fiat_currency)}
                copy
              />
              <Row label="Recipient" value="payments@canadatoken.ca" copy />
              <Row label="Security question" value="What is the token?" />
              <Row label="Security answer" value="canadacoin" copy />
              <Row label="Reference" value={deposit.reference_code} copy highlight />
              <Row label="You'll receive" value={formatToken(deposit.token_amount, "CCT")} />
            </div>

            <ProofUpload depositId={deposit.id} />

            <div className="flex gap-2">
              <Button asChild className="flex-1">
                <Link to="/dashboard">Done</Link>
              </Button>
              <Button variant="outline" className="flex-1" onClick={onClose}>
                Add more money
              </Button>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

function Row({
  label,
  value,
  highlight,
  copy,
}: {
  label: string;
  value: string;
  highlight?: boolean;
  copy?: boolean;
}) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex items-center justify-between gap-4">
      <div className="text-muted-foreground">{label}</div>
      <div
        className={`flex items-center gap-2 ${highlight ? "cc-num font-semibold text-primary" : "font-medium text-foreground"}`}
      >
        <span className="text-right">{value}</span>
        {copy && (
          <button
            onClick={() => {
              navigator.clipboard.writeText(value);
              setCopied(true);
              setTimeout(() => setCopied(false), 1500);
            }}
            className="text-muted-foreground transition-colors hover:text-foreground"
            aria-label={`Copy ${label}`}
          >
            {copied ? <Check className="h-4 w-4 text-success" /> : <Copy className="h-4 w-4" />}
          </button>
        )}
      </div>
    </div>
  );
}

function ProofUpload({ depositId }: { depositId: string }) {
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [docs, setDocs] = useState<any[]>([]);

  async function refresh() {
    const { data } = await supabase
      .from("deposit_documents")
      .select("*")
      .eq("fiat_deposit_id", depositId)
      .order("uploaded_at", { ascending: false });
    setDocs(data ?? []);
  }
  useEffect(() => {
    refresh();
  }, [depositId]);

  async function submit() {
    if (!url) return toast.error("Add a link to your confirmation screenshot");
    setBusy(true);
    const { error } = await supabase.rpc("upload_deposit_document", {
      p_deposit_id: depositId,
      p_file_url: url,
      p_file_name: name || "Transfer confirmation",
      p_doc_type: "interac_screenshot",
    });
    setBusy(false);
    if (error) return toast.error(humanError(error));
    toast.success("Confirmation sent for review");
    setUrl("");
    setName("");
    setOpen(false);
    refresh();
  }

  return (
    <div className="rounded-xl border border-dashed border-border p-4">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center gap-2 text-left text-sm font-medium text-foreground"
      >
        <Paperclip className="h-4 w-4 text-muted-foreground" />
        Add transfer confirmation
        <span className="ml-auto text-xs font-normal text-muted-foreground">Optional</span>
      </button>
      {open && (
        <div className="mt-3 space-y-2">
          <p className="text-xs text-muted-foreground">
            Paste a link to your bank confirmation or screenshot. It helps us match your transfer
            faster.
          </p>
          <Input placeholder="https://…" value={url} onChange={(e) => setUrl(e.target.value)} />
          <Input
            placeholder="Description (optional)"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <Button size="sm" onClick={submit} disabled={busy}>
            {busy ? "Sending…" : "Send confirmation"}
          </Button>
        </div>
      )}
      {docs.length > 0 && (
        <ul className="mt-3 space-y-1 text-xs text-muted-foreground">
          {docs.map((d) => (
            <li key={d.id} className="flex items-center justify-between gap-2">
              <a href={d.file_url} target="_blank" rel="noreferrer" className="truncate underline">
                {d.file_name}
              </a>
              <Badge variant="secondary" className="capitalize">
                {d.status}
              </Badge>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
