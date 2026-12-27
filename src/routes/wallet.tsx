import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { AppShell } from "@/components/app/AppShell";
import { RequireAuth } from "@/components/RequireAuth";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { requestWalletNonce, verifyWalletSignature } from "@/lib/solana.functions";
import { ConnectWalletModal, type ConnectStep } from "@/components/wallet/ConnectWalletModal";
import { formatToken, humanError } from "@/lib/money";
import { toast } from "sonner";
import {
  ArrowDownToLine,
  ArrowUpRight,
  ExternalLink,
  QrCode,
  Repeat,
  ShieldAlert,
  ShieldCheck,
  Wallet as WalletIcon,
} from "lucide-react";
import bs58 from "bs58";

export const Route = createFileRoute("/wallet")({
  head: () => ({
    meta: [
      { title: "Wallet — Canada Coin Token" },
      {
        name: "description",
        content: "Your CCT and CCPT balances, wallet connections and money actions in one place.",
      },
      { property: "og:title", content: "Wallet — Canada Coin Token" },
      { property: "og:description", content: "Balances, networks and wallet connections." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: () => (
    <RequireAuth>
      <WalletPage />
    </RequireAuth>
  ),
});

const CAD_PER_CCT = 1 / 280;

interface PhantomProvider {
  isPhantom?: boolean;
  publicKey?: { toString(): string } | null;
  connect(): Promise<{ publicKey: { toString(): string } }>;
  signMessage(msg: Uint8Array, enc: string): Promise<{ signature: Uint8Array }>;
}

function getProvider(): PhantomProvider | undefined {
  const w = window as unknown as {
    phantom?: { solana?: PhantomProvider };
    solana?: PhantomProvider;
  };
  return w.phantom?.solana ?? w.solana;
}

function WalletPage() {
  const { user } = useAuth();
  const [address, setAddress] = useState<string | null>(null);
  const [verified, setVerified] = useState(false);
  const [balances, setBalances] = useState({ CCT: 0, CCPT: 0 });
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<ConnectStep>("choose");
  const requestNonceFn = useServerFn(requestWalletNonce);
  const verifyFn = useServerFn(verifyWalletSignature);

  async function load() {
    if (!user) return;
    const { data: w } = await supabase
      .from("wallets")
      .select("id")
      .eq("user_id", user.id)
      .maybeSingle();
    const [linkRes, balRes] = await Promise.all([
      supabase
        .from("solana_wallet_links" as never)
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
      w
        ? supabase.from("wallet_balances").select("token,balance").eq("wallet_id", w.id)
        : Promise.resolve({ data: [] as { token: string; balance: number }[] }),
    ]);
    const link = linkRes.data as unknown as { wallet_address?: string; verified?: boolean } | null;
    setAddress(link?.wallet_address ?? null);
    setVerified(!!link?.verified);
    const next = { CCT: 0, CCPT: 0 };
    (balRes.data ?? []).forEach((b) => {
      if (b.token === "CCT") next.CCT = Number(b.balance);
      if (b.token === "CCPT") next.CCPT = Number(b.balance);
    });
    setBalances(next);
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  async function connect() {
    const provider = getProvider();
    if (!provider?.isPhantom) {
      toast.error("Phantom was not detected in this browser.");
      return;
    }
    setBusy(true);
    try {
      const resp = await provider.connect();
      const addr = resp.publicKey.toString();
      setAddress(addr);
      await supabase.from("solana_wallet_links" as never).upsert(
        {
          user_id: user!.id,
          wallet_address: addr,
          wallet_type: "phantom",
          verified: false,
        } as never,
        { onConflict: "user_id,wallet_address" },
      );
      setStep("signing");

      const { message } = await requestNonceFn({ data: { address: addr } });
      const signed = await provider.signMessage(new TextEncoder().encode(message), "utf8");
      await verifyFn({
        data: { address: addr, signature: bs58.encode(signed.signature), message },
      });
      setStep("linked");
      await load();
    } catch (e) {
      toast.error(
        humanError(e, "We couldn't link that wallet. Nothing has changed on your account."),
      );
    } finally {
      setBusy(false);
    }
  }

  const total = balances.CCT + balances.CCPT;

  return (
    <AppShell title="Wallet">
      <section className="cc-hairline rounded-3xl border bg-background p-6 sm:p-7">
        <div className="cc-label">Available purchasing power</div>
        <div className="mt-1.5 flex flex-wrap items-baseline gap-3">
          <span className="cc-num text-[2.75rem] font-bold leading-none text-foreground sm:text-5xl">
            {formatToken(total)}
          </span>
          <span className="text-sm font-medium text-muted-foreground">
            ≈ C${(total * CAD_PER_CCT).toLocaleString("en-CA", { maximumFractionDigits: 2 })}
          </span>
        </div>
        <div className="mt-6 flex flex-wrap gap-2">
          <Button size="sm" className="rounded-full" asChild>
            <Link to="/transfer" search={{ intent: "add_money" } as never}>
              <ArrowDownToLine className="mr-1.5 h-4 w-4" /> Add money
            </Link>
          </Button>
          <Button size="sm" variant="outline" className="rounded-full" asChild>
            <Link to="/transfer" search={{ intent: "convert" } as never}>
              <Repeat className="mr-1.5 h-4 w-4" /> Convert
            </Link>
          </Button>
          <Button size="sm" variant="outline" className="rounded-full" asChild>
            <Link to="/transfer" search={{ intent: "pay" } as never}>
              <QrCode className="mr-1.5 h-4 w-4" /> Pay
            </Link>
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="rounded-full"
            onClick={() => setOpen(true)}
          >
            <ArrowUpRight className="mr-1.5 h-4 w-4" /> Receive
          </Button>
        </div>
      </section>

      <section className="cc-hairline overflow-hidden rounded-2xl border bg-background">
        <div className="cc-hairline flex items-center justify-between border-b px-5 py-3.5">
          <h3 className="text-sm font-semibold text-foreground">Assets</h3>
          <span className="cc-label">Internal ledger</span>
        </div>
        <div className="hidden grid-cols-[minmax(0,2fr)_repeat(4,minmax(0,1fr))] gap-3 px-5 py-2.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground sm:grid">
          <span>Asset</span>
          <span className="text-right">Balance</span>
          <span className="text-right">Equivalent</span>
          <span className="text-right">Network</span>
          <span className="text-right">Status</span>
        </div>
        <AssetRow name="Canada Coin Token" symbol="CCT" amount={balances.CCT} />
        <AssetRow name="Cuba Coin Peso Token" symbol="CCPT" amount={balances.CCPT} />
      </section>

      <section className="cc-hairline rounded-2xl border bg-background p-5">
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-4">
          <div className="flex min-w-0 items-start gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-surface-2 text-foreground">
              <WalletIcon className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <div className="font-semibold text-foreground">Phantom</div>
              <div className="cc-num truncate text-xs text-muted-foreground">
                {address
                  ? `${address.slice(0, 6)}…${address.slice(-6)} · Devnet`
                  : "Not connected · optional"}
              </div>
              {address && (
                <span
                  className={`mt-1.5 inline-flex items-center gap-1 text-[11px] font-semibold ${
                    verified ? "text-success" : "text-warning"
                  }`}
                >
                  {verified ? (
                    <ShieldCheck className="h-3 w-3" />
                  ) : (
                    <ShieldAlert className="h-3 w-3" />
                  )}
                  {verified ? "Ownership verified" : "Signature pending"}
                </span>
              )}
            </div>
          </div>
          <div className="flex shrink-0 flex-col items-end gap-2">
            <Button
              size="sm"
              variant={address ? "outline" : "default"}
              onClick={() => {
                setStep(address && !verified ? "signing" : "choose");
                setOpen(true);
              }}
            >
              {address ? (verified ? "Manage" : "Verify wallet") : "Connect wallet"}
            </Button>
            {address && (
              <a
                className="inline-flex items-center text-[11px] font-semibold text-muted-foreground hover:text-foreground"
                href={`https://explorer.solana.com/address/${address}?cluster=devnet`}
                target="_blank"
                rel="noreferrer"
              >
                Explorer <ExternalLink className="ml-1 h-3 w-3" />
              </a>
            )}
          </div>
        </div>
        <p className="mt-4 rounded-xl bg-warning-soft px-3 py-2.5 text-[12px] leading-snug text-foreground">
          Canada Coin Token will never ask for your recovery phrase or private key. Wallet
          connection is optional and is only used to verify ownership on Solana devnet.
        </p>
      </section>

      <ConnectWalletModal
        open={open}
        onOpenChange={setOpen}
        step={step}
        address={address}
        busy={busy}
        onConnect={connect}
        onSkip={() => setOpen(false)}
      />
    </AppShell>
  );
}

function AssetRow({ name, symbol, amount }: { name: string; symbol: string; amount: number }) {
  return (
    <div className="cc-hairline grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-t px-5 py-4 transition-colors hover:bg-surface sm:grid-cols-[minmax(0,2fr)_repeat(4,minmax(0,1fr))]">
      <div className="min-w-0">
        <div className="truncate text-sm font-semibold text-foreground">{name}</div>
        <div className="cc-label">{symbol}</div>
      </div>
      <div className="cc-num text-right text-sm font-bold text-foreground">
        {formatToken(amount)}
      </div>
      <div className="cc-num hidden text-right text-sm text-muted-foreground sm:block">
        C${(amount * CAD_PER_CCT).toLocaleString("en-CA", { maximumFractionDigits: 2 })}
      </div>
      <div className="hidden text-right text-xs text-muted-foreground sm:block">Internal</div>
      <div className="hidden text-right text-xs font-semibold text-success sm:block">Available</div>
    </div>
  );
}
