import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { SiteLayout } from "@/components/SiteLayout";
import { RequireAuth } from "@/components/RequireAuth";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Copy } from "lucide-react";

export const Route = createFileRoute("/buy")({
  head: () => ({ meta: [{ title: "Buy CCT — Canada Coin Token" }] }),
  component: () => (
    <RequireAuth>
      <Buy />
    </RequireAuth>
  ),
});

const RATES: Record<string, number> = { CAD: 280, USD: 310, EUR: 320 };

function Buy() {
  const { user } = useAuth();
  const [currency, setCurrency] = useState("CAD");
  const [amount, setAmount] = useState("100");
  const [submitting, setSubmitting] = useState(false);
  const [deposit, setDeposit] = useState<any>(null);

  const cctAmount = (parseFloat(amount || "0") * RATES[currency]) || 0;

  async function handleCreate() {
    if (!user) return;
    const fiat = parseFloat(amount);
    if (!fiat || fiat <= 0) {
      toast.error("Enter an amount greater than 0");
      return;
    }
    setSubmitting(true);
    const reference = `CCT-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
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
      })
      .select()
      .single();
    setSubmitting(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    setDeposit(data);
    toast.success("Deposit request created. Send your e-Transfer using the reference code.");
  }

  if (deposit) {
    return (
      <SiteLayout>
        <div className="container mx-auto max-w-2xl px-4 py-16">
          <Card className="p-8">
            <h1 className="text-2xl font-bold text-secondary">Send your Interac e-Transfer</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Once we receive and confirm your transfer, your CCT will appear in your wallet.
            </p>
            <div className="mt-6 space-y-4 rounded-lg bg-muted p-6 text-sm">
              <Row label="Send to" value="payments@canadatoken.ca" />
              <Row label="Amount" value={`${deposit.fiat_amount} ${deposit.fiat_currency}`} />
              <Row label="Reference / message" value={deposit.reference_code} highlight />
              <Row label="You will receive" value={`${Number(deposit.token_amount).toFixed(2)} CCT`} />
            </div>
            <div className="mt-6 flex gap-2">
              <Button asChild className="flex-1">
                <a href="/dashboard">Back to dashboard</a>
              </Button>
              <Button variant="outline" className="flex-1" onClick={() => setDeposit(null)}>
                Create another
              </Button>
            </div>
            <p className="mt-6 text-xs text-muted-foreground">
              Status: <span className="font-medium capitalize">{deposit.status.replace(/_/g, " ")}</span>. We'll credit your wallet within 1 business day after the transfer is received.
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

        <Card className="mt-8 p-8">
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
          </div>

          <div className="mt-6 rounded-lg bg-muted p-6">
            <div className="text-sm text-muted-foreground">You'll receive</div>
            <div className="mt-1 text-3xl font-bold text-secondary">{cctAmount.toFixed(2)} CCT</div>
            <div className="mt-1 text-xs text-muted-foreground">Rate: 1 {currency} = {RATES[currency]} CCT</div>
          </div>

          <Button className="mt-6 w-full" size="lg" onClick={handleCreate} disabled={submitting}>
            {submitting ? "Creating..." : "Create deposit request"}
          </Button>
          <p className="mt-3 text-center text-xs text-muted-foreground">
            By continuing you agree to our terms. KYC may be required for larger amounts.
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
          <button
            onClick={() => {
              navigator.clipboard.writeText(value);
              toast.success("Copied");
            }}
            className="text-muted-foreground hover:text-foreground"
            aria-label="Copy"
          >
            <Copy className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );
}
