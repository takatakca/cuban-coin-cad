import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { AlertTriangle, CheckCircle2 } from "lucide-react";

const sb = supabase as any;

type Counts = {
  users: number;
  verifiedUsers: number;
  kycPending: number;
  merchants: number;
  merchantsPending: number;
  depositsPending: number;
  depositsConfirmed: number;
  refundsOpen: number;
  disputesOpen: number;
  flagsOpen: number;
  fraudOpen: number;
  maintenance: boolean;
  mainnet: boolean;
  publicTrading: boolean;
  devnetMints: number;
  treasury: string | null;
};

async function countTable(table: string, filter?: (q: any) => any): Promise<number> {
  let q = sb.from(table).select("id", { count: "exact", head: true });
  if (filter) q = filter(q);
  const { count } = await q;
  return count ?? 0;
}

export function OverviewTab() {
  const [c, setC] = useState<Counts | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [
          users,
          verifiedUsers,
          kycPending,
          merchants,
          merchantsPending,
          depositsPending,
          depositsConfirmed,
          refundsOpen,
          disputesOpen,
          flagsOpen,
          fraudOpen,
          settings,
          mints,
        ] = await Promise.all([
          countTable("profiles"),
          countTable("profiles", (q) => q.eq("phone_verified", true)),
          countTable("kyc_cases", (q) => q.in("status", ["pending", "in_review"])),
          countTable("merchants"),
          countTable("merchants", (q) => q.eq("status", "pending")),
          countTable("fiat_deposits", (q) => q.in("status", ["pending", "awaiting_confirmation"])),
          countTable("fiat_deposits", (q) => q.eq("status", "confirmed")),
          countTable("refunds", (q) => q.in("status", ["requested", "under_review"])),
          countTable("disputes", (q) =>
            q.in("status", ["open", "under_review", "merchant_responded"]),
          ),
          countTable("compliance_flags", (q) => q.eq("status", "open")),
          countTable("fraud_events", (q) => q.eq("status", "open")),
          sb.from("platform_settings").select("key,value"),
          sb
            .from("solana_token_mints")
            .select("mint_address,authority_public_key")
            .eq("network", "devnet")
            .eq("status", "active"),
        ]);
        const get = (k: string) => settings.data?.find((s: any) => s.key === k)?.value === true;
        const treasury =
          mints.data?.find((m: any) => m.authority_public_key)?.authority_public_key ?? null;
        setC({
          users,
          verifiedUsers,
          kycPending,
          merchants,
          merchantsPending,
          depositsPending,
          depositsConfirmed,
          refundsOpen,
          disputesOpen,
          flagsOpen,
          fraudOpen,
          maintenance: get("maintenance_mode"),
          mainnet: get("mainnet_enabled"),
          publicTrading: get("public_trading_enabled"),
          devnetMints: mints.data?.length ?? 0,
          treasury,
        });
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading)
    return <Card className="p-6 text-sm text-muted-foreground">Loading platform health…</Card>;
  if (!c) return <Card className="p-6 text-sm text-destructive">Failed to load overview.</Card>;

  const warnings: string[] = [];
  if (c.mainnet) warnings.push("Mainnet is ENABLED — verify legal approval.");
  if (c.publicTrading) warnings.push("Public trading is ENABLED — verify regulatory approval.");
  if (c.devnetMints === 0) warnings.push("No active devnet mint addresses configured.");
  if (!c.treasury) warnings.push("No Solana devnet treasury / authority address recorded.");
  if (c.depositsPending > 25) warnings.push(`${c.depositsPending} deposits awaiting review.`);
  if (c.fraudOpen > 0) warnings.push(`${c.fraudOpen} open fraud event(s).`);

  return (
    <div className="space-y-6">
      {warnings.length > 0 ? (
        <Card className="border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
          <div className="flex items-start gap-2">
            <AlertTriangle className="mt-0.5 h-5 w-5" />
            <div>
              <div className="font-semibold">Health warnings</div>
              <ul className="mt-1 list-disc pl-5">
                {warnings.map((w) => (
                  <li key={w}>{w}</li>
                ))}
              </ul>
            </div>
          </div>
        </Card>
      ) : (
        <Card className="border-emerald-300 bg-emerald-50 p-4 text-sm text-emerald-900">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5" />
            <span>No platform health warnings.</span>
          </div>
        </Card>
      )}

      <Section title="Users">
        <Stat label="Total users" value={c.users} />
        <Stat label="Phone-verified" value={c.verifiedUsers} />
        <Stat label="KYC pending" value={c.kycPending} highlight={c.kycPending > 0} />
      </Section>

      <Section title="Merchants">
        <Stat label="Total merchants" value={c.merchants} />
        <Stat
          label="Pending merchants"
          value={c.merchantsPending}
          highlight={c.merchantsPending > 0}
        />
      </Section>

      <Section title="Finance">
        <Stat
          label="Deposits pending"
          value={c.depositsPending}
          highlight={c.depositsPending > 0}
        />
        <Stat label="Deposits confirmed" value={c.depositsConfirmed} />
        <Stat label="Open refunds" value={c.refundsOpen} highlight={c.refundsOpen > 0} />
        <Stat label="Open disputes" value={c.disputesOpen} highlight={c.disputesOpen > 0} />
      </Section>

      <Section title="Compliance">
        <Stat label="Open flags" value={c.flagsOpen} highlight={c.flagsOpen > 0} />
        <Stat label="Open fraud events" value={c.fraudOpen} highlight={c.fraudOpen > 0} />
      </Section>

      <Section title="Platform">
        <StatusCard label="Maintenance mode" on={c.maintenance} okWhen="off" />
        <StatusCard
          label="Solana devnet"
          on={c.devnetMints > 0}
          okWhen="on"
          detail={`${c.devnetMints} mint(s)`}
        />
        <StatusCard label="Mainnet" on={c.mainnet} okWhen="off" />
        <StatusCard label="Public trading" on={c.publicTrading} okWhen="off" />
      </Section>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="text-sm font-semibold uppercase text-muted-foreground">{title}</h3>
      <div className="mt-2 grid gap-3 sm:grid-cols-2 md:grid-cols-4">{children}</div>
    </div>
  );
}

function Stat({ label, value, highlight }: { label: string; value: number; highlight?: boolean }) {
  return (
    <Card className={`p-4 ${highlight ? "border-amber-300" : ""}`}>
      <div className="text-xs uppercase text-muted-foreground">{label}</div>
      <div className="mt-1 text-2xl font-bold text-secondary">{value}</div>
    </Card>
  );
}

function StatusCard({
  label,
  on,
  okWhen,
  detail,
}: {
  label: string;
  on: boolean;
  okWhen: "on" | "off";
  detail?: string;
}) {
  const isOk = (okWhen === "on" && on) || (okWhen === "off" && !on);
  return (
    <Card className={`p-4 ${isOk ? "" : "border-destructive"}`}>
      <div className="text-xs uppercase text-muted-foreground">{label}</div>
      <div className="mt-1 flex items-center gap-2">
        <Badge variant={isOk ? "outline" : "destructive"}>{on ? "ON" : "OFF"}</Badge>
        {detail && <span className="text-xs text-muted-foreground">{detail}</span>}
      </div>
    </Card>
  );
}
