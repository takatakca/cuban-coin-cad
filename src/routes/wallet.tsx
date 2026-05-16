import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { SiteLayout } from "@/components/SiteLayout";
import { RequireAuth } from "@/components/RequireAuth";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { requestWalletNonce, verifyWalletSignature } from "@/lib/solana.functions";
import { toast } from "sonner";
import { Wallet, ShieldCheck, AlertTriangle, ExternalLink } from "lucide-react";
import bs58 from "bs58";

export const Route = createFileRoute("/wallet")({
  head: () => ({ meta: [{ title: "Phantom Wallet — Canada Coin Token" }] }),
  component: () => (
    <RequireAuth>
      <WalletPage />
    </RequireAuth>
  ),
});

declare global {
  interface Window {
    solana?: any;
    phantom?: any;
  }
}

function WalletPage() {
  const { user } = useAuth();
  const [address, setAddress] = useState<string | null>(null);
  const [link, setLink] = useState<any>(null);
  const [balances, setBalances] = useState<any[]>([]);
  const [mints, setMints] = useState<any[]>([]);
  const [busy, setBusy] = useState(false);
  const requestNonceFn = useServerFn(requestWalletNonce);
  const verifyFn = useServerFn(verifyWalletSignature);

  async function load() {
    if (!user) return;
    const [{ data: w }, { data: b }, { data: m }] = await Promise.all([
      supabase.from("solana_wallet_links" as any).select("*").eq("user_id", user.id).order("created_at", { ascending: false }).limit(1).maybeSingle(),
      supabase.from("wallet_balances").select("token,balance,wallet_id").in("wallet_id",
        (await supabase.from("wallets").select("id").eq("user_id", user.id)).data?.map(x => x.id) ?? []),
      supabase.from("solana_token_mints" as any).select("*").eq("status", "active"),
    ]);
    setLink(w);
    setAddress((w as any)?.wallet_address ?? null);
    setBalances(b ?? []);
    setMints((m as any) ?? []);
  }
  useEffect(() => { load(); }, [user]);

  async function connect() {
    const provider = window?.phantom?.solana ?? window?.solana;
    if (!provider?.isPhantom) {
      toast.error("Phantom not detected. Install the Phantom browser extension.");
      return;
    }
    setBusy(true);
    try {
      const resp = await provider.connect();
      const addr = resp.publicKey.toString();
      setAddress(addr);
      // Create unverified link record
      await supabase.from("solana_wallet_links" as any).upsert({
        user_id: user!.id, wallet_address: addr, wallet_type: "phantom", verified: false,
      } as any, { onConflict: "user_id,wallet_address" });
      toast.success("Wallet connected");
      await load();
    } catch (e: any) {
      toast.error(e.message ?? "Failed to connect");
    } finally { setBusy(false); }
  }

  async function verify() {
    if (!address) return;
    const provider = window?.phantom?.solana ?? window?.solana;
    if (!provider?.isPhantom) return toast.error("Phantom not detected.");
    setBusy(true);
    try {
      if (!provider.publicKey) await provider.connect();
      const { message } = await requestNonceFn({ data: { address } });
      const encoded = new TextEncoder().encode(message);
      const signed = await provider.signMessage(encoded, "utf8");
      const sigB58 = bs58.encode(signed.signature);
      await verifyFn({ data: { address, signature: sigB58, message } });
      toast.success("Wallet verified on devnet");
      await load();
    } catch (e: any) {
      toast.error(e.message ?? "Verification failed");
    } finally { setBusy(false); }
  }

  const verified = !!link?.verified;

  return (
    <SiteLayout>
      <div className="container mx-auto px-4 py-10 max-w-3xl space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-secondary flex items-center gap-2">
            <Wallet className="h-7 w-7" /> Phantom Wallet
          </h1>
          <p className="text-muted-foreground mt-1">Connect your Phantom wallet to link CCT / CCPT on Solana devnet.</p>
        </div>

        <Card className="p-4 border-yellow-300 bg-yellow-50 dark:bg-yellow-950/30 flex gap-3">
          <AlertTriangle className="h-5 w-5 text-yellow-600 mt-0.5" />
          <div className="text-sm">
            <div className="font-semibold">Devnet only</div>
            <div className="text-muted-foreground">
              This integration uses Solana devnet. Tokens here have no monetary value. Switch Phantom to <strong>Devnet</strong> in Settings → Developer Settings.
            </div>
          </div>
        </Card>

        <Card className="p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm text-muted-foreground">Status</div>
              <div className="text-lg font-semibold flex items-center gap-2">
                {address ? (
                  <>
                    <code className="text-xs bg-muted px-2 py-1 rounded">{address.slice(0,6)}…{address.slice(-6)}</code>
                    {verified
                      ? <Badge className="bg-green-600"><ShieldCheck className="h-3 w-3 mr-1" />Verified</Badge>
                      : <Badge variant="secondary">Unverified</Badge>}
                  </>
                ) : <span className="text-muted-foreground">Not connected</span>}
              </div>
            </div>
            <div className="flex gap-2">
              {!address && <Button onClick={connect} disabled={busy}>Connect Phantom</Button>}
              {address && !verified && <Button onClick={verify} disabled={busy}>Verify wallet</Button>}
              {address && (
                <Button asChild variant="outline" size="sm">
                  <a href={`https://explorer.solana.com/address/${address}?cluster=devnet`} target="_blank" rel="noreferrer">
                    Explorer <ExternalLink className="h-3 w-3 ml-1" />
                  </a>
                </Button>
              )}
            </div>
          </div>
        </Card>

        <Card className="p-6">
          <h2 className="font-semibold mb-3">Internal balances</h2>
          <div className="grid grid-cols-2 gap-4">
            {["CCT","CCPT"].map(t => {
              const row = balances.find((b:any) => b.token === t);
              return (
                <div key={t} className="border rounded p-4">
                  <div className="text-xs text-muted-foreground">{t}</div>
                  <div className="text-2xl font-bold">{Number(row?.balance ?? 0).toFixed(2)}</div>
                </div>
              );
            })}
          </div>
        </Card>

        <Card className="p-6">
          <h2 className="font-semibold mb-3">Devnet mint addresses</h2>
          {mints.length === 0 && <p className="text-sm text-muted-foreground">No active mints configured yet. Admin will configure CCT/CCPT mint addresses.</p>}
          <div className="space-y-2">
            {mints.map((m:any) => (
              <div key={m.id} className="flex items-center justify-between text-sm border-b pb-2">
                <div><Badge variant="outline">{m.token_symbol}</Badge> <code className="ml-2 text-xs">{m.mint_address}</code></div>
                <a className="text-primary text-xs underline" href={`https://explorer.solana.com/address/${m.mint_address}?cluster=${m.network}`} target="_blank" rel="noreferrer">view</a>
              </div>
            ))}
          </div>
        </Card>

        <div className="text-sm text-muted-foreground">
          See the <Link to="/security" className="text-primary underline">security page</Link> to manage other account protections.
        </div>
      </div>
    </SiteLayout>
  );
}
