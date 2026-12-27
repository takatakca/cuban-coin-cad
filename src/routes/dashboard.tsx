import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/app/AppShell";
import { RequireAuth } from "@/components/RequireAuth";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { fetchActivity, type ActivityItem } from "@/lib/activity";
import { ActivityRow } from "@/components/ActivityRow";
import { formatToken, greeting } from "@/lib/money";
import {
  ArrowDownToLine,
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Repeat,
  QrCode,
  ShieldAlert,
  ShieldCheck,
  Store,
  Wallet,
} from "lucide-react";

export const Route = createFileRoute("/dashboard")({
  head: () => ({
    meta: [
      { title: "Overview — Canada Coin Token" },
      {
        name: "description",
        content: "Your purchasing power, recent activity and next steps in one money home screen.",
      },
      { property: "og:title", content: "Overview — Canada Coin Token" },
      {
        property: "og:description",
        content: "Balances, activity and account protection in one place.",
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: () => (
    <RequireAuth>
      <Dashboard />
    </RequireAuth>
  ),
});

const CAD_PER_CCT = 1 / 280;

const ACTIONS = [
  {
    to: "/transfer" as const,
    search: { intent: "add_money" as const },
    label: "Add money",
    icon: ArrowDownToLine,
  },
  {
    to: "/transfer" as const,
    search: { intent: "convert" as const },
    label: "Convert",
    icon: Repeat,
  },
  { to: "/transfer" as const, search: { intent: "pay" as const }, label: "Pay", icon: QrCode },
  { to: "/wallet" as const, search: undefined, label: "Receive", icon: ArrowUpRight },
];

function Dashboard() {
  const { user } = useAuth();
  const [balances, setBalances] = useState({ CCT: 0, CCPT: 0 });
  const [activity, setActivity] = useState<ActivityItem[]>([]);
  const [kyc, setKyc] = useState<{ status?: string; risk_level?: string } | null>(null);
  const [profile, setProfile] = useState<{
    phone_verified?: boolean;
    display_name?: string | null;
  } | null>(null);
  const [walletLinked, setWalletLinked] = useState(false);
  const [merchantCount, setMerchantCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data: w } = await supabase
        .from("wallets")
        .select("id")
        .eq("user_id", user.id)
        .maybeSingle();
      const [balancesRes, kycRes, profileRes, act, linkRes, merch] = await Promise.all([
        w
          ? supabase.from("wallet_balances").select("token,balance").eq("wallet_id", w.id)
          : Promise.resolve({ data: [] as { token: string; balance: number }[] }),
        supabase.from("kyc_cases").select("status,risk_level").eq("user_id", user.id).maybeSingle(),
        supabase
          .from("profiles")
          .select("phone_verified,display_name")
          .eq("id", user.id)
          .maybeSingle(),
        fetchActivity(user.id),
        supabase
          .from("solana_wallet_links" as never)
          .select("id")
          .eq("user_id", user.id)
          .limit(1),
        supabase
          .from("merchants")
          .select("id", { count: "exact", head: true })
          .eq("status", "approved"),
      ]);
      const next = { CCT: 0, CCPT: 0 };
      (balancesRes.data ?? []).forEach((b) => {
        if (b.token === "CCT") next.CCT = Number(b.balance);
        if (b.token === "CCPT") next.CCPT = Number(b.balance);
      });
      setBalances(next);
      setKyc(kycRes.data);
      setProfile(profileRes.data);
      setActivity(act.slice(0, 8));
      setWalletLinked(((linkRes.data as unknown[]) ?? []).length > 0);
      setMerchantCount(merch.count ?? 0);
      setLoading(false);
    })();
  }, [user]);

  const firstName =
    profile?.display_name?.split(" ")[0] ??
    user?.email?.split("@")[0]?.replace(/[._-]/g, " ") ??
    "there";
  const restricted = kyc?.risk_level === "blocked";
  const verified = kyc?.status === "approved" && !!profile?.phone_verified && !restricted;
  const total = balances.CCT + balances.CCPT;
  const pendingDeposit = activity.find((a) => a.kind === "deposit" && a.status !== "confirmed");

  return (
    <AppShell
      title="Overview"
      rail={
        <>
          <div className="cc-hairline rounded-2xl border bg-background p-5">
            <div className="cc-label">Next steps</div>
            <div className="mt-3 space-y-2.5">
              {kyc?.status !== "approved" && (
                <RailItem
                  icon={BadgeCheck}
                  title="Identity verification pending"
                  body="Verification raises your limits and unlocks merchant payments."
                  to="/kyc"
                  cta="Continue"
                />
              )}
              {!profile?.phone_verified && (
                <RailItem
                  icon={ShieldCheck}
                  title="Phone not verified"
                  body="Add a phone number to protect sign-in and payments."
                  to="/verify-phone"
                  cta="Verify"
                />
              )}
              {pendingDeposit && (
                <RailItem
                  icon={ArrowDownToLine}
                  title="Deposit awaiting confirmation"
                  body={`${formatToken(pendingDeposit.amount, pendingDeposit.token)} will appear once the transfer is matched.`}
                  to="/activity"
                  cta="Track"
                />
              )}
              {!walletLinked && (
                <RailItem
                  icon={Wallet}
                  title="Phantom wallet not connected"
                  body="Optional. Link a wallet to use Solana pilot features."
                  to="/wallet"
                  cta="Connect"
                />
              )}
              {merchantCount > 0 && (
                <RailItem
                  icon={Store}
                  title={`${merchantCount} participating merchant${merchantCount === 1 ? "" : "s"}`}
                  body="Browse what you can pay for with CCT and CCPT."
                  to="/marketplace"
                  cta="Explore"
                />
              )}
            </div>
          </div>

          <div className="cc-hairline rounded-2xl border bg-background p-5">
            <div className="cc-label">Staying safe</div>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              Canada Coin will never ask for your password, one-time code or wallet recovery phrase.
              Always verify the merchant and amount before confirming a payment.
            </p>
          </div>
        </>
      }
    >
      <header className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-4">
        <div className="min-w-0">
          <p className="text-sm text-muted-foreground">{greeting()},</p>
          <h2 className="truncate font-display text-3xl capitalize leading-tight tracking-tight text-foreground sm:text-4xl">
            {firstName}
          </h2>
        </div>
        <Link
          to="/security"
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold ${
            verified
              ? "border-success/30 bg-success-soft text-success"
              : "border-warning/30 bg-warning-soft text-foreground"
          }`}
        >
          {verified ? (
            <ShieldCheck className="h-3.5 w-3.5" />
          ) : (
            <ShieldAlert className="h-3.5 w-3.5" />
          )}
          {verified ? "Verified" : "Action required"}
        </Link>
      </header>

      {restricted && (
        <div className="cc-hairline rounded-2xl border border-destructive/40 bg-destructive/5 p-4 text-sm">
          <div className="font-semibold text-destructive">Account restricted</div>
          <p className="text-muted-foreground">
            Our compliance team has paused activity on this account. Support can explain the next
            steps.
          </p>
        </div>
      )}

      <section className="cc-hairline rounded-3xl border bg-background p-6 sm:p-7">
        <div className="cc-label">Available purchasing power</div>
        {loading ? (
          <Skeleton className="mt-3 h-12 w-64" />
        ) : (
          <div className="mt-1.5 flex flex-wrap items-baseline gap-3">
            <span className="cc-num text-[2.75rem] font-bold leading-none text-foreground sm:text-5xl">
              {formatToken(total)}
            </span>
            <span className="text-sm font-medium text-muted-foreground">
              credits · ≈ C$
              {(total * CAD_PER_CCT).toLocaleString("en-CA", { maximumFractionDigits: 2 })}
            </span>
          </div>
        )}

        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <BalanceLine
            label="Canada Coin Token"
            token="CCT"
            amount={balances.CCT}
            loading={loading}
          />
          <BalanceLine
            label="Cuba Coin Peso Token"
            token="CCPT"
            amount={balances.CCPT}
            loading={loading}
          />
        </div>

        <div className="mt-6 flex flex-wrap gap-2">
          {ACTIONS.map(({ to, search, label, icon: Icon }) => (
            <Button
              key={label}
              variant={label === "Add money" ? "default" : "outline"}
              size="sm"
              className="rounded-full"
              asChild
            >
              <Link to={to} search={search as never}>
                <Icon className="mr-1.5 h-4 w-4" />
                {label}
              </Link>
            </Button>
          ))}
        </div>
      </section>

      <section>
        <div className="flex items-center justify-between">
          <h3 className="text-base font-semibold text-foreground">Activity</h3>
          <Button variant="ghost" size="sm" asChild>
            <Link to="/activity">
              See all <ArrowRight className="ml-1 h-3.5 w-3.5" />
            </Link>
          </Button>
        </div>
        <div className="cc-hairline mt-2 rounded-2xl border bg-background px-2 py-1 sm:px-3">
          {loading ? (
            <div className="space-y-3 p-3">
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} className="h-14 w-full" />
              ))}
            </div>
          ) : activity.length === 0 ? (
            <div className="p-10 text-center text-sm text-muted-foreground">
              Nothing here yet. Add money to make your first merchant payment.
            </div>
          ) : (
            <div className="divide-y">
              {activity.map((i) => (
                <ActivityRow key={i.id} item={i} />
              ))}
            </div>
          )}
        </div>
      </section>
    </AppShell>
  );
}

function BalanceLine({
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
    <div className="cc-hairline flex items-center justify-between gap-3 rounded-2xl border bg-surface px-4 py-3.5">
      <div className="min-w-0">
        <div className="truncate text-sm font-medium text-foreground">{label}</div>
        <div className="cc-label">{token}</div>
      </div>
      {loading ? (
        <Skeleton className="h-6 w-20" />
      ) : (
        <div className="cc-num shrink-0 text-lg font-bold text-foreground">
          {formatToken(amount)}
        </div>
      )}
    </div>
  );
}

function RailItem({
  icon: Icon,
  title,
  body,
  to,
  cta,
}: {
  icon: typeof BadgeCheck;
  title: string;
  body: string;
  to: string;
  cta: string;
}) {
  return (
    <div className="cc-hairline rounded-xl border bg-surface p-3.5">
      <div className="flex items-start gap-2.5">
        <Icon className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
        <div className="min-w-0">
          <div className="text-sm font-semibold text-foreground">{title}</div>
          <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{body}</p>
          <Link
            to={to}
            className="mt-2 inline-flex items-center text-xs font-semibold text-primary"
          >
            {cta} <ArrowRight className="ml-1 h-3 w-3" />
          </Link>
        </div>
      </div>
    </div>
  );
}
