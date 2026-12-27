import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";

const sb = supabase as any;

type Window = 7 | 30 | 90;

type Bucket = { date: string; value: number };

function sinceISO(days: number) {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() - (days - 1));
  return d.toISOString();
}

function bucketByDay(
  rows: { created_at: string }[],
  days: number,
  valueOf: (r: any) => number = () => 1,
): Bucket[] {
  const start = new Date(sinceISO(days));
  const buckets: Record<string, number> = {};
  for (let i = 0; i < days; i++) {
    const d = new Date(start);
    d.setUTCDate(d.getUTCDate() + i);
    buckets[d.toISOString().slice(0, 10)] = 0;
  }
  for (const r of rows) {
    const k = r.created_at.slice(0, 10);
    if (k in buckets) buckets[k] += valueOf(r);
  }
  return Object.entries(buckets).map(([date, value]) => ({ date, value }));
}

async function fetchAll(table: string, since: string, extraSelect = "created_at") {
  // Pull up to 5k rows per table for the window. Adequate for pilot scale.
  const { data, error } = await sb
    .from(table)
    .select(extraSelect)
    .gte("created_at", since)
    .order("created_at", { ascending: true })
    .limit(5000);
  if (error) return [];
  return data ?? [];
}

async function countWhere(table: string, filter?: (q: any) => any) {
  let q = sb.from(table).select("id", { count: "exact", head: true });
  if (filter) q = filter(q);
  const { count } = await q;
  return count ?? 0;
}

type Metrics = {
  // user funnel (all-time + window)
  signupsTotal: number;
  signupsWindow: number;
  phoneVerifiedTotal: number;
  kycSubmittedTotal: number;
  kycApprovedTotal: number;
  firstDepositorsTotal: number;
  firstBuyersTotal: number;
  // financial
  depositsRequestedWindow: number;
  depositsRequestedAmt: number;
  depositsConfirmedWindow: number;
  depositsConfirmedAmt: number;
  cctIssuedWindow: number;
  ccptConvertedWindow: number;
  gmvWindow: number;
  ordersPaidWindow: number;
  // merchants
  merchantsActiveWindow: number;
  merchantsTotal: number;
  settlementsRequestedWindow: number;
  settlementsPaidWindow: number;
  // compliance
  flagsOpen: number;
  fraudOpen: number;
  kycPending: number;
  disputesOpen: number;
  // charts
  signupsSeries: Bucket[];
  depositsSeries: Bucket[];
  gmvSeries: Bucket[];
};

export function MetricsTab() {
  const [win, setWin] = useState<Window>(30);
  const [loading, setLoading] = useState(true);
  const [m, setM] = useState<Metrics | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      const since = sinceISO(win);
      try {
        const [
          profilesAll,
          profilesWin,
          phoneVer,
          kycSubmitted,
          kycApproved,
          depReqRows,
          depConfRows,
          convRows,
          orderRows,
          merchantsTotal,
          merchantsActiveRows,
          settReq,
          settPaid,
          flagsOpen,
          fraudOpen,
          kycPending,
          disputesOpen,
          firstDepositors,
          firstBuyers,
        ] = await Promise.all([
          countWhere("profiles"),
          countWhere("profiles", (q) => q.gte("created_at", since)),
          countWhere("profiles", (q) => q.eq("phone_verified", true)),
          countWhere("kyc_cases", (q) => q.not("submitted_at", "is", null)),
          countWhere("kyc_cases", (q) => q.eq("status", "approved")),
          fetchAll("fiat_deposits", since, "created_at,fiat_amount,token_amount,status"),
          fetchAll("fiat_deposits", since, "created_at,fiat_amount,token_amount,status").then(
            (rows: any[]) => rows.filter((r) => r.status === "confirmed"),
          ),
          fetchAll("token_conversions", since, "created_at,from_amount,to_amount,status"),
          fetchAll("orders", since, "created_at,total_amount,status,merchant_id"),
          countWhere("merchants"),
          fetchAll("orders", since, "created_at,merchant_id,status"),
          countWhere("settlement_requests", (q) => q.gte("created_at", since)),
          countWhere("settlement_requests", (q) => q.eq("status", "paid").gte("created_at", since)),
          countWhere("compliance_flags", (q) => q.eq("status", "open")),
          countWhere("fraud_events", (q) => q.eq("status", "open")),
          countWhere("kyc_cases", (q) => q.in("status", ["pending", "in_review"])),
          countWhere("disputes", (q) =>
            q.in("status", ["open", "under_review", "merchant_responded"]),
          ),
          countWhere("fiat_deposits", (q) => q.eq("status", "confirmed")),
          countWhere("orders", (q) => q.eq("status", "paid")),
        ]);

        const depReqAmt = depReqRows.reduce(
          (s: number, r: any) => s + Number(r.fiat_amount || 0),
          0,
        );
        const depConfAmt = depConfRows.reduce(
          (s: number, r: any) => s + Number(r.fiat_amount || 0),
          0,
        );
        const cctIssued = depConfRows.reduce(
          (s: number, r: any) => s + Number(r.token_amount || 0),
          0,
        );
        const ccptConverted = convRows
          .filter((r: any) => r.status === "completed")
          .reduce((s: number, r: any) => s + Number(r.to_amount || 0), 0);
        const paidOrders = orderRows.filter((r: any) => r.status === "paid");
        const gmv = paidOrders.reduce((s: number, r: any) => s + Number(r.total_amount || 0), 0);
        const activeMerchants = new Set(
          merchantsActiveRows
            .filter((r: any) => r.status === "paid")
            .map((r: any) => r.merchant_id),
        ).size;

        if (cancelled) return;
        setM({
          signupsTotal: profilesAll,
          signupsWindow: profilesWin,
          phoneVerifiedTotal: phoneVer,
          kycSubmittedTotal: kycSubmitted,
          kycApprovedTotal: kycApproved,
          firstDepositorsTotal: firstDepositors,
          firstBuyersTotal: firstBuyers,
          depositsRequestedWindow: depReqRows.length,
          depositsRequestedAmt: depReqAmt,
          depositsConfirmedWindow: depConfRows.length,
          depositsConfirmedAmt: depConfAmt,
          cctIssuedWindow: cctIssued,
          ccptConvertedWindow: ccptConverted,
          gmvWindow: gmv,
          ordersPaidWindow: paidOrders.length,
          merchantsTotal,
          merchantsActiveWindow: activeMerchants,
          settlementsRequestedWindow: settReq,
          settlementsPaidWindow: settPaid,
          flagsOpen,
          fraudOpen,
          kycPending,
          disputesOpen,
          signupsSeries: bucketByDay(profilesWin ? await fetchAll("profiles", since) : [], win),
          depositsSeries: bucketByDay(depConfRows, win, (r) => Number(r.fiat_amount || 0)),
          gmvSeries: bucketByDay(paidOrders, win, (r) => Number(r.total_amount || 0)),
        });
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [win]);

  const kycCompletionPct = useMemo(() => {
    if (!m || m.kycSubmittedTotal === 0) return 0;
    return Math.round((m.kycApprovedTotal / m.kycSubmittedTotal) * 100);
  }, [m]);

  async function exportCSV() {
    if (!m) return;
    const rows: [string, string | number][] = [
      ["window_days", win],
      ["signups_total", m.signupsTotal],
      ["signups_window", m.signupsWindow],
      ["phone_verified_total", m.phoneVerifiedTotal],
      ["kyc_submitted_total", m.kycSubmittedTotal],
      ["kyc_approved_total", m.kycApprovedTotal],
      ["kyc_completion_pct", kycCompletionPct],
      ["first_depositors_total", m.firstDepositorsTotal],
      ["first_buyers_total", m.firstBuyersTotal],
      ["deposits_requested_window", m.depositsRequestedWindow],
      ["deposits_requested_amount_cad", m.depositsRequestedAmt.toFixed(2)],
      ["deposits_confirmed_window", m.depositsConfirmedWindow],
      ["deposits_confirmed_amount_cad", m.depositsConfirmedAmt.toFixed(2)],
      ["cct_issued_window", m.cctIssuedWindow.toFixed(2)],
      ["ccpt_converted_window", m.ccptConvertedWindow.toFixed(2)],
      ["gmv_window", m.gmvWindow.toFixed(2)],
      ["orders_paid_window", m.ordersPaidWindow],
      ["merchants_total", m.merchantsTotal],
      ["merchants_active_window", m.merchantsActiveWindow],
      ["settlements_requested_window", m.settlementsRequestedWindow],
      ["settlements_paid_window", m.settlementsPaidWindow],
      ["flags_open", m.flagsOpen],
      ["fraud_open", m.fraudOpen],
      ["kyc_pending", m.kycPending],
      ["disputes_open", m.disputesOpen],
    ];
    const csv = "metric,value\n" + rows.map(([k, v]) => `${k},${v}`).join("\n");
    const fileName = `cct-metrics-${win}d-${new Date().toISOString().slice(0, 10)}.csv`;

    // Metrics exports use the same durable audit RPC as compliance exports.
    // Pass the complete function signature and block the download on failure.
    const { error: auditError } = await sb.rpc("log_report_export", {
      p_report_type: "metrics_dashboard",
      p_date_from: sinceISO(win),
      p_date_to: new Date().toISOString(),
      p_filters: { window_days: win },
      p_file_name: fileName,
      p_row_count: rows.length,
    });
    if (auditError) {
      toast.error("Export audit log unavailable. No file was downloaded.");
      return;
    }

    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName;
    a.click();
    URL.revokeObjectURL(url);
  }

  if (loading) return <Card className="p-6 text-sm text-muted-foreground">Loading metrics…</Card>;
  if (!m) return <Card className="p-6 text-sm text-destructive">Failed to load metrics.</Card>;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-xs uppercase text-muted-foreground">Window:</span>
          {[7, 30, 90].map((w) => (
            <Button
              key={w}
              size="sm"
              variant={win === w ? "default" : "outline"}
              onClick={() => setWin(w as Window)}
            >
              {w}d
            </Button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline">Devnet pilot</Badge>
          <Button size="sm" variant="outline" onClick={exportCSV}>
            Export CSV
          </Button>
        </div>
      </div>

      <Section title="User funnel (all-time)">
        <Stat label="Signups" value={m.signupsTotal} />
        <Stat
          label="Phone verified"
          value={m.phoneVerifiedTotal}
          sub={pct(m.phoneVerifiedTotal, m.signupsTotal)}
        />
        <Stat
          label="KYC submitted"
          value={m.kycSubmittedTotal}
          sub={pct(m.kycSubmittedTotal, m.signupsTotal)}
        />
        <Stat
          label="KYC approved"
          value={m.kycApprovedTotal}
          sub={`${kycCompletionPct}% of submitted`}
        />
        <Stat
          label="First deposit"
          value={m.firstDepositorsTotal}
          sub={pct(m.firstDepositorsTotal, m.signupsTotal)}
        />
        <Stat label="First purchase" value={m.firstBuyersTotal} />
        <Stat label={`New signups (${win}d)`} value={m.signupsWindow} />
      </Section>

      <Section title={`Financials (last ${win}d)`}>
        <Stat
          label="Deposits requested"
          value={m.depositsRequestedWindow}
          sub={`${m.depositsRequestedAmt.toFixed(2)} CAD`}
        />
        <Stat
          label="Deposits confirmed"
          value={m.depositsConfirmedWindow}
          sub={`${m.depositsConfirmedAmt.toFixed(2)} CAD`}
        />
        <Stat label="CCT issued" value={Number(m.cctIssuedWindow.toFixed(2))} />
        <Stat label="CCPT converted" value={Number(m.ccptConvertedWindow.toFixed(2))} />
        <Stat
          label="Marketplace GMV"
          value={Number(m.gmvWindow.toFixed(2))}
          sub={`${m.ordersPaidWindow} paid orders`}
        />
      </Section>

      <Section title={`Merchants (last ${win}d)`}>
        <Stat label="Total merchants" value={m.merchantsTotal} />
        <Stat
          label="Active merchants"
          value={m.merchantsActiveWindow}
          sub="received ≥1 paid order"
        />
        <Stat label="Settlements requested" value={m.settlementsRequestedWindow} />
        <Stat label="Settlements paid" value={m.settlementsPaidWindow} />
      </Section>

      <Section title="Compliance queue (live)">
        <Stat label="Pending KYC" value={m.kycPending} highlight={m.kycPending > 0} />
        <Stat label="Open flags" value={m.flagsOpen} highlight={m.flagsOpen > 0} />
        <Stat label="Open fraud events" value={m.fraudOpen} highlight={m.fraudOpen > 0} />
        <Stat label="Open disputes" value={m.disputesOpen} highlight={m.disputesOpen > 0} />
      </Section>

      <div className="grid gap-4 md:grid-cols-3">
        <Chart title="Signups / day" data={m.signupsSeries} />
        <Chart title="Confirmed deposits (CAD) / day" data={m.depositsSeries} />
        <Chart title="GMV / day" data={m.gmvSeries} />
      </div>
    </div>
  );
}

function pct(n: number, d: number) {
  if (!d) return "—";
  return `${Math.round((n / d) * 100)}% of signups`;
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="text-sm font-semibold uppercase text-muted-foreground">{title}</h3>
      <div className="mt-2 grid gap-3 sm:grid-cols-2 md:grid-cols-4">{children}</div>
    </div>
  );
}

function Stat({
  label,
  value,
  sub,
  highlight,
}: {
  label: string;
  value: number;
  sub?: string;
  highlight?: boolean;
}) {
  return (
    <Card className={`p-4 ${highlight ? "border-amber-300" : ""}`}>
      <div className="text-xs uppercase text-muted-foreground">{label}</div>
      <div className="mt-1 text-2xl font-bold text-secondary">
        {typeof value === "number" ? value.toLocaleString() : value}
      </div>
      {sub && <div className="mt-1 text-xs text-muted-foreground">{sub}</div>}
    </Card>
  );
}

function Chart({ title, data }: { title: string; data: Bucket[] }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  const total = data.reduce((s, d) => s + d.value, 0);
  return (
    <Card className="p-4">
      <div className="flex items-baseline justify-between">
        <div className="text-xs uppercase text-muted-foreground">{title}</div>
        <div className="text-xs text-muted-foreground">
          total {total.toLocaleString(undefined, { maximumFractionDigits: 2 })}
        </div>
      </div>
      <div className="mt-3 flex h-24 items-end gap-[2px]">
        {data.map((d) => (
          <div
            key={d.date}
            title={`${d.date}: ${d.value.toLocaleString(undefined, { maximumFractionDigits: 2 })}`}
            className="flex-1 rounded-sm bg-primary/70"
            style={{ height: `${(d.value / max) * 100}%`, minHeight: d.value > 0 ? 2 : 1 }}
          />
        ))}
      </div>
      <div className="mt-1 flex justify-between text-[10px] text-muted-foreground">
        <span>{data[0]?.date.slice(5)}</span>
        <span>{data[data.length - 1]?.date.slice(5)}</span>
      </div>
    </Card>
  );
}
