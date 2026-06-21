import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { SiteLayout } from "@/components/SiteLayout";
import { LegalDisclaimer } from "@/components/LegalDisclaimer";
import { RequireAuth } from "@/components/RequireAuth";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth } from "@/lib/auth";
import { loadPilotSettings } from "@/lib/pilot";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Copy, ShieldAlert } from "lucide-react";

export const Route = createFileRoute("/buy")({
  head: () => ({ meta: [{ title: "Buy CCT — Canada Coin Token" }] }),
  component: () => (
    <RequireAuth>
      <Buy />
    </RequireAuth>
  ),
});

const RATES: Record<string, number> = { CAD: 280, USD: 310, EUR: 320 };
const STARTER_LIMIT = 100;

function genRef() {
  const d = new Date();
  const ymd = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  const rand = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `CCT-${ymd}-${rand}`;
}

function Buy() {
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

  const cctAmount = (parseFloat(amount || "0") * RATES[currency]) || 0;

  useEffect(() => {
    if (!user) return;
    (async () => {
      const [{ data: k }, { data: l }, { data: p }, { count }] = await Promise.all([
        supabase.from("kyc_cases").select("status,risk_level,rejection_reason").eq("user_id", user.id).maybeSingle(),
        supabase.from("user_limits").select("*").eq("user_id", user.id).maybeSingle(),
        supabase.from("profiles").select("phone_verified,email_verified").eq("id", user.id).maybeSingle(),
        supabase.from("fiat_deposits").select("id", { count: "exact", head: true }).eq("user_id", user.id).neq("status", "confirmed"),
      ]);
      setKyc(k);
      setLimits(l);
      setProfile(p);
      setPendingCount(count ?? 0);
      if (user.email) setSenderEmail(user.email);
    })();
  }, [user]);

  const blocked = kyc?.risk_level === "blocked";
  const approved = kyc?.status === "approved";
  const pending = kyc?.status === "pending" || kyc?.status === "in_review";
  const emailVerified = !!profile?.email_verified || !!user?.email_confirmed_at;
  const phoneVerified = !!profile?.phone_verified;
  const effectiveSingleLimit = approved ? Number(limits?.single_transaction_limit ?? 2500) : STARTER_LIMIT;

  async function logFraud(eventType: string, severity: "low" | "medium" | "high", metadata: any) {
    if (!user) return;
    await supabase.from("fraud_events").insert({
      user_id: user.id, event_type: eventType, severity, metadata,
    });
  }

  async function handleCreate() {
    if (!user) return;
    const ps = await loadPilotSettings(true);
    if (ps.pilot_mode_enabled && !ps.pilot_deposits_enabled) {
      return toast.error("Deposits are paused during the pilot.");
    }
    if (blocked) {
      await logFraud("blocked_deposit_attempt", "high", { amount, currency });
      return toast.error("Your account is restricted.");
    }
    if (pendingCount >= 5) {
      await logFraud("too_many_pending_deposits", "medium", { pendingCount });
      return toast.error("Too many pending deposits. Wait for confirmation before creating another.");
    }
    const fiat = parseFloat(amount);
    if (!fiat || fiat <= 0) return toast.error("Enter an amount greater than 0");
    if (fiat > STARTER_LIMIT && (!emailVerified || !phoneVerified)) {
      await logFraud("unverified_large_deposit", "medium", { amount, emailVerified, phoneVerified });
      return toast.error("Verify your email and phone to deposit more than the starter limit.");
    }
    if (fiat > effectiveSingleLimit) {
      await logFraud("over_limit_deposit", "medium", { amount, limit: effectiveSingleLimit });
      return toast.error(`Limit per transaction is ${effectiveSingleLimit} ${currency}. Complete verification to unlock more.`);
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
        exchange_rate: RATES[currency],
        sender_name: senderName || null,
        sender_email: senderEmail || null,
      })
      .select()
      .single();
    setSubmitting(false);
    if (error) return toast.error(error.message);
    await supabase.rpc("create_notification", {
      p_user_id: user.id,
      p_title: "Deposit created",
      p_message: `Send ${fiat} ${currency} via Interac with reference ${reference}.`,
      p_type: "info",
    });
    setDeposit(data);
    toast.success("Deposit created. Send your e-Transfer with the reference code.");
  }

  if (deposit) {
    return (
      <SiteLayout>
        <div className="container mx-auto max-w-2xl px-4 py-16">
          <Card className="p-8">
            <h1 className="text-2xl font-bold text-secondary">Send your Interac e-Transfer</h1>
            <p className="mt-2 text-sm text-muted-foreground">Once we confirm the transfer, your CCT will appear in your wallet.</p>
            <div className="mt-6 space-y-4 rounded-lg bg-muted p-6 text-sm">
              <Row label="Recipient name" value="Canada Coin Token Inc." />
              <Row label="Recipient email" value="payments@canadatoken.ca" />
              <Row label="Security question" value="What is the token?" />
              <Row label="Security answer" value="canadacoin" />
              <Row label="Amount" value={`${deposit.fiat_amount} ${deposit.fiat_currency}`} />
              <Row label="Reference / message" value={deposit.reference_code} highlight />
              <Row label="You will receive" value={`${Number(deposit.token_amount).toFixed(2)} CCT`} />
            </div>
            <Card className="mt-4 border-dashed p-3 text-xs text-muted-foreground">
              Include the reference code in the e-Transfer message. Without it we cannot match your payment.
            </Card>
            <ProofUpload depositId={deposit.id} />
            <div className="mt-6 flex gap-2">
              <Button asChild className="flex-1"><Link to="/dashboard">Back to dashboard</Link></Button>
              <Button variant="outline" className="flex-1" onClick={() => setDeposit(null)}>Create another</Button>
            </div>
            <p className="mt-6 text-xs text-muted-foreground">
              Status: <span className="font-medium capitalize">{deposit.status.replace(/_/g, " ")}</span>. Credited within 1 business day after receipt.
            </p>
          </Card>
        </div>
      </SiteLayout>
    );
  }

  return (
    <SiteLayout>
      <div className="container mx-auto max-w-2xl px-4 py-16">
        <h1 className="text-3xl font-bold text-secondary">Buy CCT</h1>
        <p className="mt-2 text-muted-foreground">Pay by Interac e-Transfer. Fixed rate, no hidden fees.</p>
        <div className="mt-4"><LegalDisclaimer variant="compact" /></div>


        {blocked ? (
          <Card className="mt-6 flex items-start gap-3 border-destructive/40 bg-destructive/10 p-4">
            <ShieldAlert className="mt-0.5 h-5 w-5 text-destructive" />
            <div className="text-sm">
              <div className="font-semibold text-destructive">Account restricted</div>
              <div className="text-muted-foreground">Contact compliance to resolve.</div>
            </div>
          </Card>
        ) : pending ? (
          <Card className="mt-6 border-border bg-muted p-4 text-sm">
            Your verification is pending. Higher purchases are locked. Limit: {STARTER_LIMIT} {currency} per transaction.
          </Card>
        ) : !approved ? (
          <Card className="mt-6 border-border bg-muted p-4 text-sm">
            You're using starter limits ({STARTER_LIMIT} {currency} per transaction). <Link to="/kyc" className="font-medium text-primary">Verify your identity</Link> to unlock more.
          </Card>
        ) : (
          <Card className="mt-6 border-border bg-accent p-4 text-sm">
            Verified. Per-transaction limit: <span className="font-semibold">{effectiveSingleLimit} {currency}</span>.
          </Card>
        )}

        {(!emailVerified || !phoneVerified) && !blocked && (
          <Card className="mt-3 border-amber-300 bg-amber-50 p-4 text-sm">
            <div className="font-semibold text-amber-900">Verification required for larger amounts</div>
            <div className="mt-1 text-amber-800">
              {!emailVerified && <span>Email not verified. </span>}
              {!phoneVerified && (
                <>Phone not verified. <Link to="/verify-phone" className="font-medium underline">Verify phone</Link>.</>
              )}
            </div>
          </Card>
        )}
        {pendingCount >= 5 && (
          <Card className="mt-3 border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive">
            You have {pendingCount} pending deposits. New deposits are blocked until they're confirmed.
          </Card>
        )}

        <Card className="mt-6 p-8">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label>Currency</Label>
              <Select value={currency} onValueChange={setCurrency}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="CAD">CAD — Canadian Dollar</SelectItem>
                  <SelectItem value="USD">USD — US Dollar</SelectItem>
                  <SelectItem value="EUR">EUR — Euro</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Amount ({currency})</Label>
              <Input type="number" min="1" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} />
            </div>
            <div>
              <Label>Sender name (on Interac)</Label>
              <Input value={senderName} onChange={(e) => setSenderName(e.target.value)} placeholder="Your full legal name" />
            </div>
            <div>
              <Label>Sender email (on Interac)</Label>
              <Input type="email" value={senderEmail} onChange={(e) => setSenderEmail(e.target.value)} />
            </div>
          </div>

          <div className="mt-6 rounded-lg bg-muted p-6">
            <div className="text-sm text-muted-foreground">You'll receive</div>
            <div className="mt-1 text-3xl font-bold text-secondary">{cctAmount.toFixed(2)} CCT</div>
            <div className="mt-1 text-xs text-muted-foreground">Rate: 1 {currency} = {RATES[currency]} CCT</div>
          </div>

          <Button className="mt-6 w-full" size="lg" onClick={handleCreate} disabled={submitting || blocked}>
            {submitting ? "Creating..." : "Create deposit request"}
          </Button>
          <p className="mt-3 text-center text-xs text-muted-foreground">
            By continuing you agree to our terms. KYC required for higher amounts.
          </p>
        </Card>
      </div>
    </SiteLayout>
  );
}

function Row({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div className="text-muted-foreground">{label}</div>
      <div className={highlight ? "flex items-center gap-2 font-mono font-bold text-primary" : "font-medium text-secondary"}>
        {value}
        {highlight && (
          <button onClick={() => { navigator.clipboard.writeText(value); toast.success("Copied"); }} className="text-muted-foreground hover:text-foreground" aria-label="Copy">
            <Copy className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );
}

function ProofUpload({ depositId }: { depositId: string }) {
  const [url, setUrl] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [docs, setDocs] = useState<any[]>([]);

  async function refresh() {
    const { data } = await supabase.from("deposit_documents").select("*").eq("fiat_deposit_id", depositId).order("uploaded_at", { ascending: false });
    setDocs(data ?? []);
  }
  useEffect(() => { refresh(); }, [depositId]);

  async function submit() {
    if (!url) return toast.error("Paste a link to your screenshot or PDF");
    setBusy(true);
    const { error } = await supabase.rpc("upload_deposit_document", {
      p_deposit_id: depositId,
      p_file_url: url,
      p_file_name: name || "proof",
      p_doc_type: "interac_screenshot",
    });
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success("Proof submitted for review");
    setUrl(""); setName(""); refresh();
  }
  return (
    <Card className="mt-4 p-4">
      <div className="text-sm font-semibold text-secondary">Optional: upload payment proof</div>
      <p className="mt-1 text-xs text-muted-foreground">Paste a public link to a screenshot or bank confirmation. Helps us match your deposit faster.</p>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <Input placeholder="File URL (https://...)" value={url} onChange={(e) => setUrl(e.target.value)} />
        <Input placeholder="File name (optional)" value={name} onChange={(e) => setName(e.target.value)} />
      </div>
      <Button className="mt-3" size="sm" onClick={submit} disabled={busy}>{busy ? "Uploading..." : "Submit proof"}</Button>
      {docs.length > 0 && (
        <ul className="mt-3 space-y-1 text-xs text-muted-foreground">
          {docs.map((d) => (
            <li key={d.id} className="flex items-center justify-between">
              <a href={d.file_url} target="_blank" rel="noreferrer" className="underline">{d.file_name}</a>
              <Badge variant="secondary" className="capitalize">{d.status}</Badge>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
