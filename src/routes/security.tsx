import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/app/AppShell";
import { RequireAuth } from "@/components/RequireAuth";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { formatDateTime } from "@/lib/money";
import {
  Fingerprint,
  KeyRound,
  Mail,
  Monitor,
  Phone,
  ShieldAlert,
  ShieldCheck,
  Wallet,
} from "lucide-react";

export const Route = createFileRoute("/security")({
  head: () => ({
    meta: [
      { title: "Security — Canada Coin Token" },
      {
        name: "description",
        content:
          "Your account protection: verification status, wallet links and recent sign-in activity.",
      },
      { property: "og:title", content: "Security — Canada Coin Token" },
      { property: "og:description", content: "Account protection and recent security activity." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: () => (
    <RequireAuth>
      <Security />
    </RequireAuth>
  ),
});

interface SessionRow {
  id: string;
  user_agent?: string | null;
  created_at?: string;
  last_seen_at?: string | null;
  revoked_at?: string | null;
}

function Security() {
  const { user } = useAuth();
  const [profile, setProfile] = useState<{
    phone_verified?: boolean;
    email_verified?: boolean;
    preferred_phone?: string;
  } | null>(null);
  const [kyc, setKyc] = useState<{ status?: string; risk_level?: string } | null>(null);
  const [walletAddr, setWalletAddr] = useState<string | null>(null);
  const [sessions, setSessions] = useState<SessionRow[]>([]);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const [p, k, w, s] = await Promise.all([
        supabase
          .from("profiles")
          .select("phone_verified,email_verified,preferred_phone")
          .eq("id", user.id)
          .maybeSingle(),
        supabase.from("kyc_cases").select("status,risk_level").eq("user_id", user.id).maybeSingle(),
        supabase
          .from("solana_wallet_links" as never)
          .select("wallet_address")
          .eq("user_id", user.id)
          .limit(1)
          .maybeSingle(),
        supabase
          .from("user_sessions" as never)
          .select("*")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false })
          .limit(5),
      ]);
      setProfile(p.data as never);
      setKyc(k.data);
      setWalletAddr(
        (w.data as unknown as { wallet_address?: string } | null)?.wallet_address ?? null,
      );
      setSessions(((s.data as unknown as SessionRow[]) ?? []).filter((x) => !x.revoked_at));
    })();
  }, [user]);

  const emailVerified = !!user?.email_confirmed_at || !!profile?.email_verified;
  const phoneVerified = !!profile?.phone_verified;
  const idApproved = kyc?.status === "approved";
  const blocked = kyc?.risk_level === "blocked";
  const activeSessions = Math.max(sessions.length, 1);

  return (
    <AppShell title="Security">
      <header>
        <h2 className="font-display text-3xl leading-tight tracking-tight text-foreground">
          Your protection
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Everything that keeps your money and your account safe, in one place.
        </p>
      </header>

      {blocked && (
        <div className="cc-hairline flex items-start gap-3 rounded-2xl border border-destructive/40 bg-destructive/5 p-4">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-destructive" />
          <div className="text-sm">
            <div className="font-semibold text-destructive">Account locked</div>
            <div className="text-muted-foreground">
              Compliance has restricted activity on this account.
            </div>
          </div>
        </div>
      )}

      <section className="cc-hairline overflow-hidden rounded-2xl border bg-background">
        <Row
          icon={Mail}
          title="Email"
          value={user?.email ?? "—"}
          ok={emailVerified}
          okLabel="Verified"
        />
        <Row
          icon={Phone}
          title="Phone"
          value={profile?.preferred_phone || "Not set"}
          ok={phoneVerified}
          okLabel="Verified"
          action={
            <Button size="sm" variant={phoneVerified ? "outline" : "default"} asChild>
              <Link to="/verify-phone">{phoneVerified ? "Change" : "Verify phone"}</Link>
            </Button>
          }
        />
        <Row
          icon={Fingerprint}
          title="Identity"
          value={idApproved ? "Approved" : kyc?.status ? `In ${kyc.status}` : "Not started"}
          ok={idApproved}
          okLabel="Approved"
          action={
            !idApproved && (
              <Button size="sm" asChild>
                <Link to="/kyc">Continue</Link>
              </Button>
            )
          }
        />
        <Row
          icon={Wallet}
          title="Phantom wallet"
          value={walletAddr ? `${walletAddr.slice(0, 6)}…${walletAddr.slice(-6)}` : "Not connected"}
          ok={!!walletAddr}
          okLabel="Connected"
          action={
            <Button size="sm" variant="outline" asChild>
              <Link to="/wallet">{walletAddr ? "Manage" : "Connect"}</Link>
            </Button>
          }
        />
        <Row
          icon={KeyRound}
          title="Password"
          value="Managed through sign-in"
          ok={true}
          okLabel="Active"
        />
        <Row
          icon={Monitor}
          title="Sessions"
          value={`${activeSessions} active`}
          ok={true}
          okLabel="Monitored"
        />
      </section>

      <section>
        <h3 className="text-sm font-semibold text-foreground">Recent security activity</h3>
        <div className="cc-hairline mt-2 divide-y rounded-2xl border bg-background">
          {sessions.length === 0 ? (
            <div className="flex items-center justify-between gap-3 px-5 py-4">
              <div className="min-w-0">
                <div className="text-sm font-medium text-foreground">Current session</div>
                <div className="text-xs text-muted-foreground">This device · signed in now</div>
              </div>
              <span className="shrink-0 text-[11px] font-semibold text-success">Current</span>
            </div>
          ) : (
            sessions.map((s, i) => (
              <div key={s.id} className="flex items-center justify-between gap-3 px-5 py-4">
                <div className="min-w-0">
                  <div className="truncate text-sm font-medium text-foreground">
                    {i === 0 ? "Current session" : "Sign-in"}
                  </div>
                  <div className="truncate text-xs text-muted-foreground">
                    {shortAgent(s.user_agent)} · {formatDateTime(s.last_seen_at ?? s.created_at)}
                  </div>
                </div>
                {i === 0 && (
                  <span className="shrink-0 text-[11px] font-semibold text-success">Current</span>
                )}
              </div>
            ))
          )}
        </div>
        <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
          Canada Coin support will never ask for your password, one-time code, private key or
          recovery phrase. If something looks unfamiliar here, contact support before moving money.
        </p>
      </section>
    </AppShell>
  );
}

function shortAgent(ua?: string | null) {
  if (!ua) return "Unknown device";
  const browser = /Edg/.test(ua)
    ? "Edge"
    : /Chrome/.test(ua)
      ? "Chrome"
      : /Safari/.test(ua)
        ? "Safari"
        : /Firefox/.test(ua)
          ? "Firefox"
          : "Browser";
  const os = /Windows/.test(ua)
    ? "Windows"
    : /Mac/.test(ua)
      ? "macOS"
      : /Android/.test(ua)
        ? "Android"
        : /iPhone|iPad/.test(ua)
          ? "iOS"
          : "Unknown OS";
  return `${browser} · ${os}`;
}

function Row({
  icon: Icon,
  title,
  value,
  ok,
  okLabel,
  action,
}: {
  icon: typeof Mail;
  title: string;
  value: string;
  ok: boolean;
  okLabel: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="cc-hairline grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 border-b px-5 py-4 last:border-b-0">
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-surface-2 text-foreground">
        <Icon className="h-4 w-4" />
      </span>
      <div className="min-w-0">
        <div className="text-sm font-semibold text-foreground">{title}</div>
        <div className="truncate text-xs text-muted-foreground">{value}</div>
      </div>
      <div className="flex shrink-0 items-center gap-3">
        <span
          className={`hidden text-[11px] font-semibold sm:inline ${ok ? "text-success" : "text-warning"}`}
        >
          {ok ? (
            <span className="inline-flex items-center gap-1">
              <ShieldCheck className="h-3 w-3" /> {okLabel}
            </span>
          ) : (
            "Action required"
          )}
        </span>
        {action}
      </div>
    </div>
  );
}
