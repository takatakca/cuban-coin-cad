import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { SiteLayout } from "@/components/SiteLayout";
import { RequireAuth } from "@/components/RequireAuth";
import { NotificationsPanel } from "@/components/NotificationsPanel";
import { PilotTasksWidget } from "@/components/PilotTasksWidget";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { Badge } from "@/components/ui/badge";
import { ArrowRight, Coins, Mail, Phone, ShieldCheck, ShoppingBag, Wallet } from "lucide-react";

export const Route = createFileRoute("/dashboard")({
  head: () => ({ meta: [{ title: "Dashboard — Canada Coin Token" }] }),
  component: () => (
    <RequireAuth>
      <Dashboard />
    </RequireAuth>
  ),
});

function Dashboard() {
  const { user } = useAuth();
  const [cct, setCct] = useState(0);
  const [ccpt, setCcpt] = useState(0);
  const [recentTx, setRecentTx] = useState<any[]>([]);
  const [recentOrders, setRecentOrders] = useState<any[]>([]);
  const [kyc, setKyc] = useState<any>(null);
  const [limits, setLimits] = useState<any>(null);
  const [pendingDeposits, setPendingDeposits] = useState<any[]>([]);
  const [flags, setFlags] = useState<any[]>([]);
  const [profile, setProfile] = useState<any>(null);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data: w } = await supabase.from("wallets").select("id").eq("user_id", user.id).maybeSingle();
      if (!w) return;
      const { data: balances } = await supabase.from("wallet_balances").select("token, balance").eq("wallet_id", w.id);
      balances?.forEach((b) => {
        if (b.token === "CCT") setCct(Number(b.balance));
        if (b.token === "CCPT") setCcpt(Number(b.balance));
      });
      const [{ data: tx }, { data: orders }, { data: k }, { data: l }, { data: dep }, { data: fl }, { data: pr }] = await Promise.all([
        supabase.from("token_transactions").select("*").eq("wallet_id", w.id).order("created_at", { ascending: false }).limit(5),
        supabase.from("orders").select("*").eq("customer_user_id", user.id).order("created_at", { ascending: false }).limit(5),
        supabase.from("kyc_cases").select("*").eq("user_id", user.id).maybeSingle(),
        supabase.from("user_limits").select("*").eq("user_id", user.id).maybeSingle(),
        supabase.from("fiat_deposits").select("*").eq("user_id", user.id).neq("status", "confirmed").order("created_at", { ascending: false }).limit(5),
        supabase.from("compliance_flags").select("*").eq("user_id", user.id).eq("status", "open"),
        supabase.from("profiles").select("phone_verified,preferred_phone,email_verified").eq("id", user.id).maybeSingle(),
      ]);
      setRecentTx(tx ?? []);
      setRecentOrders(orders ?? []);
      setKyc(k);
      setLimits(l);
      setPendingDeposits(dep ?? []);
      setFlags(fl ?? []);
      setProfile(pr);
    })();
  }, [user]);

  const kycStatus = kyc?.status ?? "not_started";
  const kycMap: Record<string, { v: any; label: string }> = {
    not_started: { v: "secondary", label: "Not started" },
    pending: { v: "outline", label: "Pending review" },
    in_review: { v: "outline", label: "In review" },
    approved: { v: "default", label: "Approved" },
    rejected: { v: "destructive", label: "Rejected" },
    expired: { v: "secondary", label: "Expired" },
  };
  const restricted = kyc?.risk_level === "blocked";

  return (
    <SiteLayout>
      <div className="container mx-auto px-4 py-12">
        <h1 className="text-3xl font-bold text-secondary">Welcome back</h1>
        <p className="mt-1 text-muted-foreground">{user?.email}</p>

        <div className="mt-8 grid gap-4 md:grid-cols-3">
          <BalanceCard token="CCT" amount={cct} icon={<Wallet />} />
          <BalanceCard token="CCPT" amount={ccpt} icon={<Coins />} />
          <Card className="flex flex-col justify-between p-6">
            <div>
              <div className="text-sm font-medium text-muted-foreground">Quick actions</div>
              <div className="mt-1 text-lg font-semibold text-secondary">Top up your wallet</div>
            </div>
            <div className="mt-4 flex gap-2">
              <Button asChild className="flex-1">
                <Link to="/buy">Buy CCT</Link>
              </Button>
              <Button asChild variant="outline" className="flex-1">
                <Link to="/marketplace">
                  <ShoppingBag className="mr-1 h-4 w-4" /> Shop
                </Link>
              </Button>
            </div>
          </Card>
        </div>

        {restricted && (
          <Card className="mt-6 border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive">
            Account restricted by compliance. Purchases and marketplace checkout are disabled.
          </Card>
        )}
        {flags.length > 0 && !restricted && (
          <Card className="mt-6 border-destructive/30 bg-destructive/5 p-4 text-sm">
            <div className="font-semibold text-destructive">{flags.length} open compliance {flags.length === 1 ? "flag" : "flags"}</div>
            <div className="text-muted-foreground">{flags[0].title}</div>
          </Card>
        )}

        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <Card className="p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                <ShieldCheck className="h-4 w-4" /> Identity verification
              </div>
              <Badge variant={kycMap[kycStatus].v}>{kycMap[kycStatus].label}</Badge>
            </div>
            {kycStatus === "rejected" && kyc?.rejection_reason && (
              <p className="mt-3 text-xs text-destructive">{kyc.rejection_reason}</p>
            )}
            {kycStatus !== "approved" && (
              <Button asChild size="sm" className="mt-4 w-full"><Link to="/kyc">{kycStatus === "not_started" ? "Start verification" : "View verification"}</Link></Button>
            )}
          </Card>
          <Card className="p-6">
            <div className="text-sm font-medium text-muted-foreground">Current limits</div>
            <div className="mt-3 space-y-1 text-sm">
              <div className="flex justify-between"><span className="text-muted-foreground">Per transaction</span><span className="font-semibold">{Number(limits?.single_transaction_limit ?? 500).toFixed(0)} CAD</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Daily</span><span className="font-semibold">{Number(limits?.daily_purchase_limit ?? 500).toFixed(0)} CAD</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Monthly</span><span className="font-semibold">{Number(limits?.monthly_purchase_limit ?? 2000).toFixed(0)} CAD</span></div>
            </div>
          </Card>
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <Card className="p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                <Mail className="h-4 w-4" /> Email
              </div>
              <Badge variant={profile?.email_verified || user?.email_confirmed_at ? "default" : "destructive"}>
                {profile?.email_verified || user?.email_confirmed_at ? "Verified" : "Unverified"}
              </Badge>
            </div>
            <p className="mt-2 truncate text-sm">{user?.email}</p>
          </Card>
          <Card className="p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
                <Phone className="h-4 w-4" /> Phone
              </div>
              <Badge variant={profile?.phone_verified ? "default" : "outline"}>
                {profile?.phone_verified ? "Verified" : "Not verified"}
              </Badge>
            </div>
            <div className="mt-2 flex items-center justify-between gap-2">
              <p className="truncate text-sm font-mono">{profile?.preferred_phone || "—"}</p>
              {!profile?.phone_verified && (
                <Button asChild size="sm"><Link to="/verify-phone">Verify</Link></Button>
              )}
            </div>
          </Card>
        </div>

        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <NotificationsPanel />
          <PilotTasksWidget type="customer" />
        </div>


        {pendingDeposits.length > 0 && (
          <Card className="mt-6 p-6">
            <h2 className="text-lg font-semibold text-secondary">Pending deposits</h2>
            <ul className="mt-3 divide-y divide-border text-sm">
              {pendingDeposits.map((d) => (
                <li key={d.id} className="flex items-center justify-between py-3">
                  <div>
                    <div className="font-mono text-xs">{d.reference_code}</div>
                    <div className="text-xs capitalize text-muted-foreground">{d.status.replace(/_/g, " ")}</div>
                  </div>
                  <div className="font-semibold">{d.fiat_amount} {d.fiat_currency} → {Number(d.token_amount).toFixed(0)} CCT</div>
                </li>
              ))}
            </ul>
          </Card>
        )}

        <div className="mt-10 grid gap-6 md:grid-cols-2">
          <Card className="p-6">
            <h2 className="text-lg font-semibold text-secondary">Recent transactions</h2>
            {recentTx.length === 0 ? (
              <p className="mt-4 text-sm text-muted-foreground">No activity yet.</p>
            ) : (
              <ul className="mt-4 divide-y divide-border">
                {recentTx.map((t) => (
                  <li key={t.id} className="flex items-center justify-between py-3 text-sm">
                    <div>
                      <div className="font-medium capitalize">{t.tx_type.replace(/_/g, " ")}</div>
                      <div className="text-xs text-muted-foreground">{new Date(t.created_at).toLocaleString()}</div>
                    </div>
                    <div className={Number(t.amount) >= 0 ? "font-semibold text-primary" : "font-semibold text-destructive"}>
                      {Number(t.amount) >= 0 ? "+" : ""}{Number(t.amount).toFixed(2)} {t.token}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
          <Card className="p-6">
            <h2 className="text-lg font-semibold text-secondary">Recent orders</h2>
            {recentOrders.length === 0 ? (
              <p className="mt-4 text-sm text-muted-foreground">No orders yet.</p>
            ) : (
              <ul className="mt-4 divide-y divide-border">
                {recentOrders.map((o) => (
                  <li key={o.id} className="flex items-center justify-between py-3 text-sm">
                    <div>
                      <div className="font-medium">Order #{o.id.slice(0, 8)}</div>
                      <div className="text-xs capitalize text-muted-foreground">{o.status}</div>
                    </div>
                    <div className="font-semibold">{Number(o.total_cct).toFixed(2)} CCT</div>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <div className="mt-10">
          <Card className="flex items-center justify-between p-6">
            <div>
              <div className="text-lg font-semibold text-secondary">Become a merchant</div>
              <div className="text-sm text-muted-foreground">Apply to accept CCT/CCPT for your business.</div>
            </div>
            <Button asChild variant="outline">
              <Link to="/merchant/apply">
                Apply <ArrowRight className="ml-1 h-4 w-4" />
              </Link>
            </Button>
          </Card>
        </div>
      </div>
    </SiteLayout>
  );
}

function BalanceCard({ token, amount, icon }: { token: string; amount: number; icon: React.ReactNode }) {
  return (
    <Card className="p-6">
      <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
        <span className="flex h-8 w-8 items-center justify-center rounded-md bg-accent text-secondary">{icon}</span>
        {token} balance
      </div>
      <div className="mt-3 text-3xl font-bold text-secondary">{amount.toFixed(2)}</div>
      <div className="mt-1 text-xs text-muted-foreground">{token}</div>
    </Card>
  );
}
