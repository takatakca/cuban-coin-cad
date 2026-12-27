import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";

const sb = supabase as any;

const STATUS_COLORS: Record<string, "default" | "secondary" | "outline" | "destructive"> = {
  requested: "secondary",
  in_review: "secondary",
  approved: "default",
  paid: "default",
  rejected: "destructive",
  cancelled: "outline",
};

export function SettlementsTab() {
  const [rows, setRows] = useState<any[]>([]);
  const [merchants, setMerchants] = useState<Record<string, any>>({});
  const [balances, setBalances] = useState<any[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [selected, setSelected] = useState<any>(null);
  const [approveAmount, setApproveAmount] = useState("");
  const [notes, setNotes] = useState("");
  const [holdMerchant, setHoldMerchant] = useState<any>(null);
  const [holdAmount, setHoldAmount] = useState("");
  const [holdToken, setHoldToken] = useState("CCT");
  const [holdReason, setHoldReason] = useState("");

  async function load() {
    const [s, m, b] = await Promise.all([
      sb
        .from("settlement_requests")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(200),
      sb
        .from("merchants")
        .select("id,business_name,country,risk_level,cuba_redemption_allowed,owner_user_id"),
      sb.from("merchant_balances").select("*").order("updated_at", { ascending: false }),
    ]);
    setRows(s.data ?? []);
    const map: Record<string, any> = {};
    (m.data ?? []).forEach((x: any) => (map[x.id] = x));
    setMerchants(map);
    setBalances(b.data ?? []);
  }
  useEffect(() => {
    load();
  }, []);

  const filtered = statusFilter === "all" ? rows : rows.filter((r) => r.status === statusFilter);

  async function review() {
    const { error } = await sb.rpc("admin_review_settlement", {
      p_id: selected.id,
      p_notes: notes,
    });
    if (error) return toast.error(error.message);
    toast.success("Marked in review");
    setSelected(null);
    setNotes("");
    load();
  }
  async function approve() {
    const amt = Number(approveAmount || selected.requested_amount);
    const { error } = await sb.rpc("admin_approve_settlement", {
      p_id: selected.id,
      p_approved_amount: amt,
      p_notes: notes || null,
    });
    if (error) return toast.error(error.message);
    toast.success("Approved");
    setSelected(null);
    setNotes("");
    setApproveAmount("");
    load();
  }
  async function reject() {
    if (!notes) return toast.error("Reason required");
    const { error } = await sb.rpc("admin_reject_settlement", {
      p_id: selected.id,
      p_reason: notes,
    });
    if (error) return toast.error(error.message);
    toast.success("Rejected");
    setSelected(null);
    setNotes("");
    load();
  }
  async function holdBalance() {
    const { error } = await sb.rpc("admin_hold_merchant_balance", {
      p_merchant_id: holdMerchant.id,
      p_token: holdToken,
      p_amount: Number(holdAmount),
      p_reason: holdReason,
    });
    if (error) return toast.error(error.message);
    toast.success("Balance held");
    setHoldMerchant(null);
    setHoldAmount("");
    setHoldReason("");
    load();
  }
  async function releaseBalance() {
    const { error } = await sb.rpc("admin_release_merchant_balance", {
      p_merchant_id: holdMerchant.id,
      p_token: holdToken,
      p_amount: Number(holdAmount),
      p_reason: holdReason,
    });
    if (error) return toast.error(error.message);
    toast.success("Balance released");
    setHoldMerchant(null);
    setHoldAmount("");
    setHoldReason("");
    load();
  }

  return (
    <div className="space-y-6">
      <Card className="p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-lg font-semibold text-secondary">Settlement queue</h3>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {["all", "requested", "in_review", "approved", "paid", "rejected", "cancelled"].map(
                (s) => (
                  <SelectItem key={s} value={s}>
                    {s}
                  </SelectItem>
                ),
              )}
            </SelectContent>
          </Select>
        </div>
        {filtered.length === 0 ? (
          <p className="mt-4 text-sm text-muted-foreground">No settlement requests.</p>
        ) : (
          <table className="mt-4 w-full text-sm">
            <thead className="text-left text-xs uppercase text-muted-foreground">
              <tr>
                <th className="py-2">Merchant</th>
                <th>Amount</th>
                <th>Destination</th>
                <th>Status</th>
                <th>Requested</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((r) => {
                const m = merchants[r.merchant_id];
                return (
                  <tr key={r.id} className="border-t border-border">
                    <td className="py-3">
                      <div className="font-medium">
                        {m?.business_name ?? r.merchant_id.slice(0, 8)}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {m?.country} · risk {m?.risk_level}
                      </div>
                    </td>
                    <td className="font-semibold">
                      {Number(r.requested_amount).toFixed(2)} {r.token_symbol}
                    </td>
                    <td className="text-xs capitalize">{r.destination_type.replace(/_/g, " ")}</td>
                    <td>
                      <Badge variant={STATUS_COLORS[r.status] ?? "outline"} className="capitalize">
                        {r.status.replace(/_/g, " ")}
                      </Badge>
                    </td>
                    <td className="text-xs">{new Date(r.created_at).toLocaleDateString()}</td>
                    <td className="text-right">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setSelected(r);
                          setApproveAmount(String(r.requested_amount));
                          setNotes(r.compliance_notes ?? "");
                        }}
                      >
                        Manage
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </Card>

      <Card className="p-6">
        <h3 className="text-lg font-semibold text-secondary">Merchant balances</h3>
        {balances.length === 0 ? (
          <p className="mt-4 text-sm text-muted-foreground">No merchant balances yet.</p>
        ) : (
          <table className="mt-4 w-full text-sm">
            <thead className="text-left text-xs uppercase text-muted-foreground">
              <tr>
                <th className="py-2">Merchant</th>
                <th>Token</th>
                <th>Available</th>
                <th>Held</th>
                <th>Lifetime</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {balances.map((b) => {
                const m = merchants[b.merchant_id];
                return (
                  <tr key={b.id} className="border-t border-border">
                    <td className="py-3">{m?.business_name ?? b.merchant_id.slice(0, 8)}</td>
                    <td>{b.token_symbol}</td>
                    <td className="font-semibold">{Number(b.available_balance).toFixed(2)}</td>
                    <td className="text-amber-600">{Number(b.held_balance).toFixed(2)}</td>
                    <td className="text-xs">{Number(b.lifetime_volume).toFixed(2)}</td>
                    <td className="text-right">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setHoldMerchant(m ?? { id: b.merchant_id, business_name: "Merchant" });
                          setHoldToken(b.token_symbol);
                        }}
                      >
                        Hold/release
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </Card>

      <Dialog open={!!selected} onOpenChange={(o) => !o && setSelected(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Settlement #{selected?.id?.slice(0, 8)}</DialogTitle>
          </DialogHeader>
          {selected && (
            <div className="space-y-3 text-sm">
              <div>
                Merchant: <b>{merchants[selected.merchant_id]?.business_name}</b>
              </div>
              <div>
                Requested:{" "}
                <b>
                  {selected.requested_amount} {selected.token_symbol}
                </b>
              </div>
              <div>
                Destination:{" "}
                <b className="capitalize">{selected.destination_type.replace(/_/g, " ")}</b>
              </div>
              {selected.destination_details &&
                Object.keys(selected.destination_details).length > 0 && (
                  <pre className="rounded bg-muted p-2 text-xs">
                    {JSON.stringify(selected.destination_details, null, 2)}
                  </pre>
                )}
              <div>
                Status:{" "}
                <Badge variant={STATUS_COLORS[selected.status]} className="capitalize">
                  {selected.status.replace(/_/g, " ")}
                </Badge>
              </div>
              <div>
                <Label>Approved amount</Label>
                <Input
                  value={approveAmount}
                  onChange={(e) => setApproveAmount(e.target.value)}
                  placeholder="Amount or txn ref"
                />
              </div>
              <div>
                <Label>Notes / rejection reason</Label>
                <Textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} />
              </div>
              <div className="flex flex-wrap gap-2 pt-2">
                {["requested", "in_review"].includes(selected.status) && (
                  <>
                    <Button size="sm" variant="outline" onClick={review}>
                      Mark in review
                    </Button>
                    <Button size="sm" onClick={approve}>
                      Approve
                    </Button>
                    <Button size="sm" variant="destructive" onClick={reject}>
                      Reject
                    </Button>
                  </>
                )}
                {selected.status === "approved" && (
                  <p className="rounded-md border border-border bg-muted p-3 text-sm text-muted-foreground">
                    External payout recording is disabled. A typed reference does not prove funds
                    were paid. This request remains approved until an authorized payment provider
                    can verify settlement.
                  </p>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={!!holdMerchant} onOpenChange={(o) => !o && setHoldMerchant(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Hold / release balance — {holdMerchant?.business_name}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 text-sm">
            <div>
              <Label>Token</Label>
              <Select value={holdToken} onValueChange={setHoldToken}>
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
                value={holdAmount}
                onChange={(e) => setHoldAmount(e.target.value)}
              />
            </div>
            <div>
              <Label>Reason</Label>
              <Textarea
                rows={2}
                value={holdReason}
                onChange={(e) => setHoldReason(e.target.value)}
              />
            </div>
            <div className="flex gap-2">
              <Button onClick={holdBalance} variant="destructive">
                Hold
              </Button>
              <Button onClick={releaseBalance}>Release</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
