import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { loadPilotSettings } from "@/lib/pilot";

const sb = supabase as any;

const STATUS_COLORS: Record<string, "default" | "secondary" | "outline" | "destructive"> = {
  requested: "secondary",
  in_review: "secondary",
  approved: "default",
  paid: "default",
  rejected: "destructive",
  cancelled: "outline",
};

export function MerchantSettlementSection({ merchant }: { merchant: any }) {
  const [balances, setBalances] = useState<any[]>([]);
  const [requests, setRequests] = useState<any[]>([]);
  const [token, setToken] = useState("CCT");
  const [amount, setAmount] = useState("");
  const [destination, setDestination] = useState("internal_credit");
  const [details, setDetails] = useState("");
  const [busy, setBusy] = useState(false);

  async function load() {
    const [b, r] = await Promise.all([
      sb.from("merchant_balances").select("*").eq("merchant_id", merchant.id),
      sb
        .from("settlement_requests")
        .select("*")
        .eq("merchant_id", merchant.id)
        .order("created_at", { ascending: false })
        .limit(20),
    ]);
    setBalances(b.data ?? []);
    setRequests(r.data ?? []);
  }
  useEffect(() => {
    load();
  }, [merchant.id]);

  async function submit() {
    const amt = Number(amount);
    if (!amt || amt <= 0) return toast.error("Enter an amount");
    const ps = await loadPilotSettings(true);
    if (ps.pilot_mode_enabled && !ps.pilot_settlements_enabled) {
      return toast.error("Settlements are paused during the pilot.");
    }
    setBusy(true);
    let parsedDetails: any = {};
    if (details.trim()) {
      try {
        parsedDetails = JSON.parse(details);
      } catch {
        parsedDetails = { note: details };
      }
    }
    const { error } = await sb.rpc("request_settlement", {
      p_merchant_id: merchant.id,
      p_token: token,
      p_amount: amt,
      p_destination: destination,
      p_details: parsedDetails,
    });
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success("Settlement requested — admin review pending");
    setAmount("");
    setDetails("");
    load();
  }

  const blocked =
    merchant.risk_level === "high" ||
    merchant.risk_level === "blocked" ||
    (merchant.country === "CU" && !merchant.cuba_redemption_allowed);

  return (
    <Card className="mt-8 p-6">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-secondary">Settlements</h2>
        <Badge variant="outline">Compliance reviewed</Badge>
      </div>
      <p className="mt-1 text-xs text-muted-foreground">
        All settlements are reviewed by admins. No automatic Cuba cash-out. Approved settlements are
        paid out manually offline.
      </p>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {balances.length === 0 ? (
          <div className="text-sm text-muted-foreground">
            No balances yet. Earn tokens through marketplace sales.
          </div>
        ) : (
          balances.map((b) => (
            <div key={b.id} className="rounded-lg border border-border p-3">
              <div className="text-xs uppercase text-muted-foreground">{b.token_symbol}</div>
              <div className="mt-1 text-2xl font-bold text-primary">
                {Number(b.available_balance).toFixed(2)}
              </div>
              <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
                <div>
                  Pending: <b>{Number(b.pending_balance).toFixed(2)}</b>
                </div>
                <div className="text-amber-600">
                  Held: <b>{Number(b.held_balance).toFixed(2)}</b>
                </div>
                <div className="col-span-2">
                  Lifetime: <b>{Number(b.lifetime_volume).toFixed(2)}</b>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {blocked ? (
        <div className="mt-4 rounded-md border border-destructive/40 bg-destructive/10 p-3 text-sm">
          Settlement is blocked for this merchant (risk level: {merchant.risk_level}
          {merchant.country === "CU" && !merchant.cuba_redemption_allowed
            ? "; Cuba redemption not authorized"
            : ""}
          ). Contact compliance.
        </div>
      ) : (
        <div className="mt-6 rounded-lg border border-border p-4">
          <div className="font-medium">Request a settlement</div>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <div>
              <Label>Token</Label>
              <Select value={token} onValueChange={setToken}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="CCT">CCT</SelectItem>
                  <SelectItem value="CCPT">CCPT</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Amount</Label>
              <Input
                type="number"
                min="0"
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </div>
            <div className="sm:col-span-2">
              <Label>Destination</Label>
              <Select value={destination} onValueChange={setDestination}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="internal_credit">Internal credit</SelectItem>
                  <SelectItem value="bank_transfer">Bank transfer (Canada)</SelectItem>
                  <SelectItem value="cuba_authorized_provider">Cuba authorized provider</SelectItem>
                  <SelectItem value="manual_cash">Manual cash payout</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="sm:col-span-2">
              <Label>Details (bank info, contact, notes)</Label>
              <Textarea
                rows={3}
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder="Reference, bank acct, etc."
              />
            </div>
          </div>
          <Button className="mt-4" disabled={busy} onClick={submit}>
            {busy ? "Submitting…" : "Request settlement"}
          </Button>
        </div>
      )}

      <div className="mt-6">
        <div className="text-sm font-medium">Recent settlement requests</div>
        {requests.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">No settlement requests yet.</p>
        ) : (
          <table className="mt-2 w-full text-sm">
            <thead className="text-left text-xs uppercase text-muted-foreground">
              <tr>
                <th className="py-2">Date</th>
                <th>Amount</th>
                <th>Destination</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {requests.map((r) => (
                <tr key={r.id} className="border-t border-border">
                  <td className="py-2 text-xs">{new Date(r.created_at).toLocaleDateString()}</td>
                  <td>
                    {Number(r.requested_amount).toFixed(2)} {r.token_symbol}
                  </td>
                  <td className="text-xs capitalize">{r.destination_type.replace(/_/g, " ")}</td>
                  <td>
                    <Badge variant={STATUS_COLORS[r.status] ?? "outline"} className="capitalize">
                      {r.status.replace(/_/g, " ")}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </Card>
  );
}
