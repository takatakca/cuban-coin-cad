import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useServerFn } from "@tanstack/react-start";
import { adminLogSolanaSync } from "@/lib/solana.functions";
import { adminMarkSolanaPayment } from "@/lib/solana-pay.functions";
import { toast } from "sonner";
import { AlertTriangle, ExternalLink } from "lucide-react";

export function SolanaTab() {
  const [links, setLinks] = useState<any[]>([]);
  const [mints, setMints] = useState<any[]>([]);
  const [txs, setTxs] = useState<any[]>([]);
  const [payments, setPayments] = useState<any[]>([]);
  const [paymentFilter, setPaymentFilter] = useState<string>("all");
  const [form, setForm] = useState({
    token: "CCT",
    mint: "",
    decimals: 9,
    authority: "",
    metadata: "",
    status: "active",
  });
  const [sync, setSync] = useState({ user: "", token: "CCT", amount: 0, to: "" });
  const syncFn = useServerFn(adminLogSolanaSync);
  const markPayFn = useServerFn(adminMarkSolanaPayment);

  async function load() {
    const [l, m, t, p] = await Promise.all([
      supabase
        .from("solana_wallet_links" as any)
        .select("*")
        .order("created_at", { ascending: false })
        .limit(100),
      supabase
        .from("solana_token_mints" as any)
        .select("*")
        .order("token_symbol"),
      supabase
        .from("solana_transactions" as any)
        .select("*")
        .order("created_at", { ascending: false })
        .limit(100),
      supabase
        .from("solana_payment_requests" as any)
        .select("*")
        .order("created_at", { ascending: false })
        .limit(100),
    ]);
    setLinks((l.data as any) ?? []);
    setMints((m.data as any) ?? []);
    setTxs((t.data as any) ?? []);
    setPayments((p.data as any) ?? []);
  }
  useEffect(() => {
    load();
  }, []);

  async function markPayment(id: string, status: "failed" | "expired") {
    try {
      await markPayFn({ data: { requestId: id, status } });
      toast.success(`Marked ${status}`);
      load();
    } catch (e: any) {
      toast.error(e.message);
    }
  }

  async function saveMint() {
    if (!form.mint) return toast.error("Mint address required");
    const { error } = await supabase.rpc("upsert_solana_mint" as any, {
      p_token: form.token,
      p_mint: form.mint,
      p_decimals: Number(form.decimals),
      p_authority: form.authority || null,
      p_metadata: form.metadata || null,
      p_status: form.status,
    });
    if (error) return toast.error(error.message);
    toast.success("Mint config saved");
    setForm({ ...form, mint: "", authority: "", metadata: "" });
    load();
  }

  async function toggleMintStatus(m: any) {
    const next = m.status === "active" ? "paused" : "active";
    const { error } = await supabase.rpc("upsert_solana_mint" as any, {
      p_token: m.token_symbol,
      p_mint: m.mint_address,
      p_decimals: m.decimals,
      p_authority: m.authority_public_key,
      p_metadata: m.metadata_uri,
      p_status: next,
    });
    if (error) return toast.error(error.message);
    toast.success(`Mint ${next}`);
    load();
  }

  async function logSync() {
    if (!sync.user || !sync.to || !sync.amount) return toast.error("Fill all fields");
    try {
      await syncFn({
        data: {
          targetUserId: sync.user,
          token: sync.token as any,
          amount: Number(sync.amount),
          toAddress: sync.to,
        },
      });
      toast.success(
        "Pending devnet sync request recorded. No on-chain transfer has been verified.",
      );
      setSync({ user: "", token: "CCT", amount: 0, to: "" });
      load();
    } catch (e: any) {
      toast.error(e.message);
    }
  }

  return (
    <div className="space-y-6">
      <Card className="p-4 border-yellow-300 bg-yellow-50 dark:bg-yellow-950/30 flex gap-3">
        <AlertTriangle className="h-5 w-5 text-yellow-600 mt-0.5" />
        <div className="text-sm">
          <div className="font-semibold">Devnet only</div>
          <div className="text-muted-foreground">
            No mainnet actions exist. Sync to devnet does not mutate the internal ledger.
          </div>
        </div>
      </Card>

      <Card className="p-6 space-y-3">
        <h3 className="font-semibold">Configure SPL mint address</h3>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          <div>
            <Label>Token</Label>
            <Select value={form.token} onValueChange={(v) => setForm({ ...form, token: v })}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="CCT">CCT</SelectItem>
                <SelectItem value="CCPT">CCPT</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="col-span-2">
            <Label>Mint address</Label>
            <Input
              value={form.mint}
              onChange={(e) => setForm({ ...form, mint: e.target.value })}
              placeholder="Public key"
            />
          </div>
          <div>
            <Label>Decimals</Label>
            <Input
              type="number"
              value={form.decimals}
              onChange={(e) => setForm({ ...form, decimals: Number(e.target.value) })}
            />
          </div>
          <div className="col-span-2">
            <Label>Authority public key</Label>
            <Input
              value={form.authority}
              onChange={(e) => setForm({ ...form, authority: e.target.value })}
            />
          </div>
          <div className="col-span-2">
            <Label>Metadata URI</Label>
            <Input
              value={form.metadata}
              onChange={(e) => setForm({ ...form, metadata: e.target.value })}
            />
          </div>
          <div>
            <Label>Status</Label>
            <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="draft">draft</SelectItem>
                <SelectItem value="active">active</SelectItem>
                <SelectItem value="paused">paused</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <Button onClick={saveMint}>Save mint</Button>
      </Card>

      <Card className="p-6">
        <h3 className="font-semibold mb-3">Token mints</h3>
        <div className="space-y-2 text-sm">
          {mints.length === 0 && <div className="text-muted-foreground">No mints configured.</div>}
          {mints.map((m) => (
            <div key={m.id} className="flex items-center justify-between border-b pb-2">
              <div>
                <Badge variant="outline">{m.token_symbol}</Badge>
                <code className="ml-2 text-xs">{m.mint_address}</code>
                <span className="ml-2 text-muted-foreground">
                  decimals: {m.decimals} • {m.network}
                </span>
                <Badge className="ml-2" variant={m.status === "active" ? "default" : "secondary"}>
                  {m.status}
                </Badge>
              </div>
              <Button size="sm" variant="outline" onClick={() => toggleMintStatus(m)}>
                {m.status === "active" ? "Pause" : "Activate"}
              </Button>
            </div>
          ))}
        </div>
      </Card>

      <Card className="p-6">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-semibold">Solana Pay requests</h3>
          <Select value={paymentFilter} onValueChange={setPaymentFilter}>
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="confirmed">Confirmed</SelectItem>
              <SelectItem value="failed">Failed</SelectItem>
              <SelectItem value="expired">Expired</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <p className="text-xs text-muted-foreground mb-3">
          Manual confirmation is disabled until a real devnet on-chain verifier is integrated. A
          request is not proof of payment.
        </p>
        <div className="space-y-3 text-sm">
          {payments.length === 0 && (
            <div className="text-muted-foreground">No payment requests.</div>
          )}
          {payments
            .filter((p) => paymentFilter === "all" || p.status === paymentFilter)
            .map((p) => (
              <div key={p.id} className="border-b pb-3 space-y-1">
                <div className="flex items-center justify-between">
                  <div>
                    <Badge variant="outline">{p.token_symbol}</Badge>
                    <span className="ml-2 font-semibold">{Number(p.amount).toFixed(2)}</span>
                    <span className="ml-2 text-xs text-muted-foreground">
                      order {p.order_id.slice(0, 8)}
                    </span>
                  </div>
                  <Badge
                    variant={
                      p.status === "confirmed"
                        ? "default"
                        : p.status === "failed" || p.status === "expired"
                          ? "destructive"
                          : "secondary"
                    }
                  >
                    {p.status}
                  </Badge>
                </div>
                <div className="text-xs text-muted-foreground break-all">
                  ref: <code>{p.reference_key}</code>
                </div>
                <div className="text-xs text-muted-foreground break-all">
                  to: <code>{p.recipient_address}</code>
                </div>
                {p.signature && (
                  <div className="text-xs break-all">
                    sig: <code>{p.signature}</code>
                  </div>
                )}
                {p.status === "pending" && (
                  <div className="flex gap-2 pt-2">
                    <Button size="sm" variant="outline" onClick={() => markPayment(p.id, "failed")}>
                      Fail
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => markPayment(p.id, "expired")}
                    >
                      Expire
                    </Button>
                  </div>
                )}
              </div>
            ))}
        </div>
      </Card>

      <Card className="p-6">
        <h3 className="font-semibold mb-3">Linked Phantom wallets</h3>
        <div className="space-y-1 text-sm">
          {links.length === 0 && (
            <div className="text-muted-foreground">No wallets linked yet.</div>
          )}
          {links.map((l) => (
            <div key={l.id} className="flex items-center justify-between border-b pb-2">
              <div>
                <code className="text-xs">
                  {l.wallet_address.slice(0, 8)}…{l.wallet_address.slice(-8)}
                </code>
                <span className="ml-2 text-muted-foreground">user: {l.user_id.slice(0, 8)}…</span>
              </div>
              <Badge
                className={l.verified ? "bg-green-600" : ""}
                variant={l.verified ? "default" : "secondary"}
              >
                {l.verified ? "verified" : "unverified"}
              </Badge>
            </div>
          ))}
        </div>
      </Card>

      <Card className="p-6 space-y-3">
        <h3 className="font-semibold">Record pending devnet sync (admin)</h3>
        <p className="text-sm text-muted-foreground">
          Creates an internal pending sync record only; no transfer is broadcast, no blockchain
          signature is fabricated, and the internal ledger is unchanged.
        </p>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="col-span-2">
            <Label>User ID</Label>
            <Input
              value={sync.user}
              onChange={(e) => setSync({ ...sync, user: e.target.value })}
              placeholder="uuid"
            />
          </div>
          <div>
            <Label>Token</Label>
            <Select value={sync.token} onValueChange={(v) => setSync({ ...sync, token: v })}>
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
              value={sync.amount}
              onChange={(e) => setSync({ ...sync, amount: Number(e.target.value) })}
            />
          </div>
          <div className="col-span-2">
            <Label>To address (Phantom)</Label>
            <Input value={sync.to} onChange={(e) => setSync({ ...sync, to: e.target.value })} />
          </div>
        </div>
        <Button onClick={logSync}>Record pending sync</Button>
      </Card>

      <Card className="p-6">
        <h3 className="font-semibold mb-3">Solana transactions</h3>
        <div className="space-y-1 text-sm">
          {txs.length === 0 && <div className="text-muted-foreground">No transactions yet.</div>}
          {txs.map((t) => (
            <div key={t.id} className="flex items-center justify-between border-b pb-2">
              <div>
                <Badge variant="outline">{t.transaction_type}</Badge>
                <span className="ml-2">
                  {t.token_symbol} {t.amount}
                </span>
                <span className="ml-2 text-muted-foreground">
                  {new Date(t.created_at).toLocaleString()}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Badge
                  variant={
                    t.status === "confirmed"
                      ? "default"
                      : t.status === "failed"
                        ? "destructive"
                        : "secondary"
                  }
                >
                  {t.status}
                </Badge>
                {t.explorer_url && (
                  <a
                    className="text-primary text-xs underline flex items-center"
                    href={t.explorer_url}
                    target="_blank"
                    rel="noreferrer"
                  >
                    explorer <ExternalLink className="h-3 w-3 ml-1" />
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
