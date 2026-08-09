import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { SiteLayout } from "@/components/SiteLayout";
import { RequireAuth } from "@/components/RequireAuth";
import { NotificationsPanel } from "@/components/NotificationsPanel";
import { PilotTasksWidget } from "@/components/PilotTasksWidget";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { fetchActivity, type ActivityItem } from "@/lib/activity";
import { ActivityRow } from "@/components/ActivityRow";
import { formatToken, greeting } from "@/lib/money";
import { ArrowRight, ArrowDownToLine, Repeat, Store, QrCode, ShieldCheck, ShieldAlert } from "lucide-react";

export const Route = createFileRoute("/dashboard")({
  head: () => ({
    meta: [
      { title: "Your money — Canada Coin Token" },
      { name: "description", content: "Your balances, recent activity and account protection in one premium money home screen." },
      { property: "og:title", content: "Your money — Canada Coin Token" },
      { property: "og:description", content: "Balances, activity and account protection in one place." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: () => (
    <RequireAuth>
      <Dashboard />
    </RequireAuth>
  ),
});

const ACTIONS = [
  { to: "/transfer" as const, search: { intent: "add_money" as const }, label: "Add money", icon: ArrowDownToLine },
  { to: "/transfer" as const, search: { intent: "convert" as const }, label: "Convert", icon: Repeat },
  { to: "/transfer" as const, search: { intent: "pay" as const }, label: "Pay", icon: QrCode },
  { to: "/marketplace" as const, search: undefined, label: "Marketplace", icon: Store },
];

function Dashboard() {
  const { user } = useAuth();
  const [balances, setBalances] = useState({ CCT: 0, CCPT: 0 });
  const [activity, setActivity] = useState<ActivityItem[]>([]);
  const [kyc, setKyc] = useState<{ status?: string; risk_level?: string } | null>(null);
  const [profile, setProfile] = useState<{ phone_verified?: boolean; email_verified?: boolean; display_name?: string | null } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data: w } = await supabase.from("wallets").select("id").eq("user_id", user.id).maybeSingle();
      const [balancesRes, kycRes, profileRes, act] = await Promise.all([
        w ? supabase.from("wallet_balances").select("token,balance").eq("wallet_id", w.id) : Promise.resolve({ data: [] as { token: string; balance: number }[] }),
        supabase.from("kyc_cases").select("status,risk_level").eq("user_id", user.id).maybeSingle(),
        supabase.from("profiles").select("phone_verified,email_verified,display_name").eq("id", user.id).maybeSingle(),
        fetchActivity(user.id),
      ]);
      const next = { CCT: 0, CCPT: 0 };
      (balancesRes.data ?? []).forEach((b) => {
        if (b.token === "CCT") next.CCT = Number(b.balance);
        if (b.token === "CCPT") next.CCPT = Number(b.balance);
      });
      setBalances(next);
      setKyc(kycRes.data);
      setProfile(profileRes.data);
      setActivity(act.slice(0, 6));
      setLoading(false);
    })();
  }, [user]);

  const firstName =
    profile?.display_name?.split(" ")[0] ?? user?.email?.split("@")[0]?.replace(/[._-]/g, " ") ?? "there";
  const restricted = kyc?.risk_level === "blocked";
  const protectedAccount = !!profile?.phone_verified && kyc?.status === "approved" && !restricted;

  return (
    <SiteLayout>
      <div className="container mx-auto max-w-4xl px-4 py-8 sm:py-12">
        <header className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-4">
          <div className="min-w-0">
            <p className="text-sm text-muted-foreground">{greeting()},</p>
            <h1 className="truncate text-2xl font-bold capitalize tracking-tight text-foreground sm:text-3xl">
              {firstName}
            </h1>
          </div>
          <Link
            to="/security"
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold ${
              protectedAccount
                ? "border-emerald-300/60 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-300"
                : "border-amber-300/60 bg-amber-50 text-amber-800 dark:bg-amber-950/30 dark:text-amber-300"
            }`}
          >
            {protectedAccount ? <ShieldCheck className="h-3.5 w-3.5" /> : <ShieldAlert className="h-3.5 w-3.5" />}
            {protectedAccount ? "Protected" : "Action required"}
          </Link>
        </header>

        {restricted && (
          <Card className="mt-5 border-destructive/40 bg-destructive/5 p-4 text-sm">
            <div className="font-semibold text-destructive">Account restricted</div>
            <p className="text-muted-foreground">
              Our compliance team has paused activity on this account. Support can explain the next steps.
            </p>
          </Card>
        )}

        <Card className="mt-6 overflow-hidden p-0">
          <div className="px-6 pt-6">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
              Available purchasing balance
            </p>
            {loading ? (
              <Skeleton className="mt-3 h-12 w-56" />
            ) : (
              <p className="mt-2 text-4xl font-bold tabular-nums tracking-tight text-foreground">
                {formatToken(balances.CCT + balances.CCPT)}{" "}
                <span className="text-base font-semibold text-muted-foreground">credits</span>
              </p>
            )}
            <div className="mt-5 grid grid-cols-2 gap-3">
              <BalanceTile label="Canada Coin Token" token="CCT" amount={balances.CCT} loading={loading} />
              <BalanceTile label="Cuba Commerce Token" token="CCPT" amount={balances.CCPT} loading={loading} />
            </div>
          </div>
          <div className="mt-6 grid grid-cols-4 border-t">
            {ACTIONS.map(({ to, search, label, icon: Icon }) => (
              <Link
                key={label}
                to={to}
                search={search as never}
                className="flex flex-col items-center gap-1.5 border-r py-4 text-[11px] font-semibold text-foreground last:border-r-0 transition-colors hover:bg-surface-2"
              >
                <Icon className="h-[18px] w-[18px]" />
                {label}
              </Link>
            ))}
          </div>
        </Card>

        <section className="mt-8">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-foreground">Recent activity</h2>
            <Button variant="ghost" size="sm" asChild>
              <Link to="/activity">
                See all <ArrowRight className="ml-1 h-3.5 w-3.5" />
              </Link>
            </Button>
          </div>
          <Card className="mt-3 p-2 sm:p-4">
            {loading ? (
              <div className="space-y-3 p-2">
                {[0, 1, 2].map((i) => (
                  <Skeleton key={i} className="h-14 w-full" />
                ))}
              </div>
            ) : activity.length === 0 ? (
              <div className="p-8 text-center text-sm text-muted-foreground">
                Nothing here yet. Add money to make your first merchant payment.
              </div>
            ) : (
              <div className="divide-y">
                {activity.map((i) => (
                  <ActivityRow key={i.id} item={i} />
                ))}
              </div>
            )}
          </Card>
        </section>

        {kyc?.status !== "approved" && (
          <Card className="mt-6 flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <div className="font-semibold text-foreground">Finish identity verification</div>
              <p className="text-sm text-muted-foreground">
                Verification raises your limits and unlocks merchant payments.
              </p>
            </div>
            <Button asChild>
              <Link to="/kyc">Continue</Link>
            </Button>
          </Card>
        )}

        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <NotificationsPanel />
          <PilotTasksWidget type="customer" />
        </div>
      </div>
    </SiteLayout>
  );
}

function BalanceTile({
  label,
  token,
  amount,
  loading,
}: {
  label: string;
  token: string;
  amount: number;
  loading: boolean;
}) {
  return (
    <div className="cc-hairline rounded-2xl border bg-surface p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="truncate text-xs text-muted-foreground">{label}</span>
        <Badge variant="outline" className="shrink-0 text-[10px]">
          {token}
        </Badge>
      </div>
      {loading ? (
        <Skeleton className="mt-2 h-7 w-24" />
      ) : (
        <div className="mt-1.5 text-xl font-bold tabular-nums text-foreground">{formatToken(amount)}</div>
      )}
    </div>
  );
}
