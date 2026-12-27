import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { SiteLayout } from "@/components/SiteLayout";
import { RequireAuth } from "@/components/RequireAuth";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { SolanaTab } from "@/components/admin/SolanaTab";
import { SettlementsTab } from "@/components/admin/SettlementsTab";
import { ReportsTab } from "@/components/admin/ReportsTab";
import { LaunchTab } from "@/components/admin/LaunchTab";
import { IncidentsTab } from "@/components/admin/IncidentsTab";
import { OverviewTab } from "@/components/admin/OverviewTab";
import { MetricsTab } from "@/components/admin/MetricsTab";
import { PilotTab } from "@/components/admin/PilotTab";
import { McpTab } from "@/components/admin/McpTab";

export const Route = createFileRoute("/admin")({
  head: () => ({ meta: [{ title: "Admin — Canada Coin Token" }] }),
  component: () => (
    <RequireAuth role="admin">
      <Admin />
    </RequireAuth>
  ),
});

function Admin() {
  const [deposits, setDeposits] = useState<any[]>([]);
  const [merchants, setMerchants] = useState<any[]>([]);
  const [audit, setAudit] = useState<any[]>([]);
  const [kycCases, setKycCases] = useState<any[]>([]);
  const [flags, setFlags] = useState<any[]>([]);
  const [rates, setRates] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [fraud, setFraud] = useState<any[]>([]);
  const [refunds, setRefunds] = useState<any[]>([]);
  const [disputes, setDisputes] = useState<any[]>([]);
  const [conversions, setConversions] = useState<any[]>([]);
  const [settings, setSettings] = useState<any[]>([]);

  async function load() {
    const [d, m, a, k, f, r, o, fr, rf, dp, cv, st] = await Promise.all([
      supabase
        .from("fiat_deposits")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(100),
      supabase.from("merchants").select("*").order("created_at", { ascending: false }).limit(100),
      supabase
        .from("admin_audit_logs")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(100),
      supabase
        .from("kyc_cases")
        .select("*")
        .in("status", ["pending", "in_review", "approved", "rejected"])
        .order("submitted_at", { ascending: false })
        .limit(100),
      supabase
        .from("compliance_flags")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(100),
      supabase.from("exchange_rates").select("*").order("created_at", { ascending: false }),
      supabase.from("orders").select("*").order("created_at", { ascending: false }).limit(50),
      supabase
        .from("fraud_events")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(100),
      supabase.from("refunds").select("*").order("created_at", { ascending: false }).limit(100),
      supabase.from("disputes").select("*").order("created_at", { ascending: false }).limit(100),
      supabase
        .from("token_conversions")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(100),
      supabase.from("app_settings").select("*").order("key"),
    ]);
    setDeposits(d.data ?? []);
    setMerchants(m.data ?? []);
    setAudit(a.data ?? []);
    setKycCases(k.data ?? []);
    setFlags(f.data ?? []);
    setRates(r.data ?? []);
    setOrders(o.data ?? []);
    setFraud(fr.data ?? []);
    setRefunds(rf.data ?? []);
    setDisputes(dp.data ?? []);
    setConversions(cv.data ?? []);
    setSettings(st.data ?? []);
  }

  useEffect(() => {
    load();
  }, []);

  const pendingDeposits = deposits.filter(
    (d) => d.status !== "confirmed" && d.status !== "rejected",
  ).length;
  const pendingMerchants = merchants.filter((m) => m.status === "pending").length;
  const pendingKyc = kycCases.filter(
    (k) => k.status === "pending" || k.status === "in_review",
  ).length;
  const openFlags = flags.filter((f) => f.status === "open").length;

  const [tab, setTab] = useState("overview");

  const NAV_GROUPS: { label: string; items: { value: string; label: string; count?: number }[] }[] =
    [
      {
        label: "Command",
        items: [
          { value: "overview", label: "Overview" },
          { value: "metrics", label: "Metrics" },
          { value: "pilot", label: "Pilot" },
          { value: "launch", label: "Launch" },
          { value: "incidents", label: "Incidents" },
        ],
      },
      {
        label: "Compliance",
        items: [
          { value: "kyc", label: "KYC", count: pendingKyc },
          { value: "flags", label: "Flags", count: openFlags },
          { value: "fraud", label: "Fraud" },
          { value: "audit", label: "Audit" },
        ],
      },
      {
        label: "Money",
        items: [
          { value: "deposits", label: "Deposits", count: pendingDeposits },
          { value: "orders", label: "Orders" },
          { value: "refunds", label: "Refunds" },
          { value: "disputes", label: "Disputes" },
          { value: "conversions", label: "Conversions" },
          { value: "settlements", label: "Settlements" },
          { value: "reports", label: "Reports" },
        ],
      },
      {
        label: "Network",
        items: [
          { value: "merchants", label: "Merchants", count: pendingMerchants },
          { value: "solana", label: "Solana" },
          { value: "settings", label: "Settings" },
          { value: "mcp", label: "MCP" },
        ],
      },
    ];
  const ALL_ITEMS = NAV_GROUPS.flatMap((g) => g.items);

  return (
    <SiteLayout>
      <div className="container mx-auto px-4 py-10">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="font-display text-3xl font-bold text-secondary">Admin console</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Compliance, deposits, merchants, KYC, and audit.
            </p>
          </div>
          <div className="flex gap-2 text-xs">
            {pendingDeposits + pendingKyc + pendingMerchants + openFlags > 0 ? (
              <Badge variant="secondary" className="rounded-full px-3 py-1">
                {pendingDeposits + pendingKyc + pendingMerchants + openFlags} items need attention
              </Badge>
            ) : (
              <Badge variant="outline" className="rounded-full px-3 py-1">
                All clear
              </Badge>
            )}
          </div>
        </div>

        <Tabs
          value={tab}
          onValueChange={setTab}
          className="mt-8 lg:grid lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-8"
        >
          {/* Mobile: compact dropdown */}
          <div className="mb-4 lg:hidden">
            <Select value={tab} onValueChange={setTab}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {NAV_GROUPS.map((g) => (
                  <div key={g.label}>
                    <div className="px-2 py-1.5 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                      {g.label}
                    </div>
                    {g.items.map((i) => (
                      <SelectItem key={i.value} value={i.value}>
                        {i.label}
                        {i.count ? ` (${i.count})` : ""}
                      </SelectItem>
                    ))}
                  </div>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Desktop: grouped sidebar */}
          <aside className="hidden lg:block">
            <nav className="sticky top-24 space-y-5">
              {NAV_GROUPS.map((g) => (
                <div key={g.label}>
                  <div className="px-3 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
                    {g.label}
                  </div>
                  <div className="space-y-0.5">
                    {g.items.map((i) => (
                      <button
                        key={i.value}
                        type="button"
                        onClick={() => setTab(i.value)}
                        className={
                          tab === i.value
                            ? "flex w-full items-center justify-between rounded-lg bg-secondary px-3 py-2 text-left text-sm font-medium text-secondary-foreground"
                            : "flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-secondary"
                        }
                      >
                        <span>{i.label}</span>
                        {i.count ? (
                          <span className="rounded-full bg-primary px-1.5 py-0.5 text-[10px] font-bold text-primary-foreground">
                            {i.count}
                          </span>
                        ) : null}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </nav>
          </aside>

          <div className="min-w-0">
            <div className="mb-4 hidden items-baseline justify-between border-b border-border pb-3 lg:flex">
              <h2 className="font-display text-lg font-semibold text-secondary">
                {ALL_ITEMS.find((i) => i.value === tab)?.label}
              </h2>
              <span className="text-xs text-muted-foreground">Admin console</span>
            </div>

            <TabsContent value="overview" className="mt-0">
              <OverviewTab />
            </TabsContent>
            <TabsContent value="metrics" className="mt-0">
              <MetricsTab />
            </TabsContent>
            <TabsContent value="pilot" className="mt-0">
              <PilotTab />
            </TabsContent>
            <TabsContent value="kyc" className="mt-0">
              <KycTab cases={kycCases} reload={load} />
            </TabsContent>
            <TabsContent value="deposits" className="mt-0">
              <DepositsTab deposits={deposits} reload={load} />
            </TabsContent>
            <TabsContent value="merchants" className="mt-0">
              <MerchantsTab merchants={merchants} reload={load} />
            </TabsContent>
            <TabsContent value="orders" className="mt-0">
              <OrdersTab orders={orders} />
            </TabsContent>
            <TabsContent value="refunds" className="mt-0">
              <RefundsTab refunds={refunds} reload={load} />
            </TabsContent>
            <TabsContent value="disputes" className="mt-0">
              <DisputesTab disputes={disputes} reload={load} />
            </TabsContent>
            <TabsContent value="conversions" className="mt-0">
              <ConversionsTab conversions={conversions} />
            </TabsContent>
            <TabsContent value="flags" className="mt-0">
              <FlagsTab flags={flags} reload={load} />
            </TabsContent>
            <TabsContent value="fraud" className="mt-0">
              <FraudTab fraud={fraud} reload={load} />
            </TabsContent>
            <TabsContent value="audit" className="mt-0">
              <AuditTab audit={audit} />
            </TabsContent>
            <TabsContent value="settings" className="mt-0">
              <SettingsTab rates={rates} settings={settings} reload={load} />
            </TabsContent>
            <TabsContent value="solana" className="mt-0">
              <SolanaTab />
            </TabsContent>
            <TabsContent value="settlements" className="mt-0">
              <SettlementsTab />
            </TabsContent>
            <TabsContent value="reports" className="mt-0">
              <ReportsTab />
            </TabsContent>
            <TabsContent value="incidents" className="mt-0">
              <IncidentsTab />
            </TabsContent>
            <TabsContent value="launch" className="mt-0">
              <LaunchTab />
            </TabsContent>
            <TabsContent value="mcp" className="mt-0">
              <McpTab />
            </TabsContent>
          </div>
        </Tabs>
      </div>
    </SiteLayout>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <Card className="p-4">
      <div className="text-xs uppercase text-muted-foreground">{label}</div>
      <div className="mt-1 text-2xl font-bold text-secondary">{value}</div>
    </Card>
  );
}

function KycTab({ cases, reload }: { cases: any[]; reload: () => void }) {
  const [selected, setSelected] = useState<any>(null);
  const [reason, setReason] = useState("");
  const [riskLevel, setRiskLevel] = useState<string>("low");
  const [riskScore, setRiskScore] = useState<string>("0");

  async function approve(id: string) {
    const { error } = await supabase.rpc("approve_kyc_case", { p_kyc_case_id: id });
    if (error) toast.error(error.message);
    else {
      toast.success("KYC approved");
      setSelected(null);
      reload();
    }
  }
  async function reject(id: string) {
    if (!reason) return toast.error("Provide a reason");
    const { error } = await supabase.rpc("reject_kyc_case", {
      p_kyc_case_id: id,
      p_reason: reason,
    });
    if (error) toast.error(error.message);
    else {
      toast.success("KYC rejected");
      setSelected(null);
      setReason("");
      reload();
    }
  }
  async function setRisk() {
    if (!selected) return;
    const { error } = await supabase.rpc("set_user_risk_level", {
      p_user_id: selected.user_id,
      p_risk_level: riskLevel as any,
      p_risk_score: Number(riskScore),
    });
    if (error) toast.error(error.message);
    else {
      toast.success("Risk updated");
      reload();
    }
  }

  return (
    <Card className="p-6">
      {cases.length === 0 ? (
        <p className="text-muted-foreground">No KYC submissions.</p>
      ) : (
        <table className="w-full text-sm">
          <thead className="text-left text-xs uppercase text-muted-foreground">
            <tr>
              <th className="py-2">Name</th>
              <th>Country</th>
              <th>Submitted</th>
              <th>Risk</th>
              <th>Status</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {cases.map((k) => (
              <tr key={k.id} className="border-t border-border">
                <td className="py-3">
                  {k.legal_first_name} {k.legal_last_name}
                </td>
                <td>{k.country}</td>
                <td className="text-xs">
                  {k.submitted_at ? new Date(k.submitted_at).toLocaleDateString() : "—"}
                </td>
                <td>
                  <Badge variant="outline" className="capitalize">
                    {k.risk_level}
                  </Badge>
                </td>
                <td>
                  <Badge
                    variant={
                      k.status === "approved"
                        ? "default"
                        : k.status === "rejected"
                          ? "destructive"
                          : "secondary"
                    }
                    className="capitalize"
                  >
                    {k.status.replace(/_/g, " ")}
                  </Badge>
                </td>
                <td className="text-right">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setSelected(k);
                      setRiskLevel(k.risk_level);
                      setRiskScore(String(k.risk_score));
                    }}
                  >
                    Review
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <Dialog open={!!selected} onOpenChange={(o) => !o && setSelected(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>KYC Case Review</DialogTitle>
          </DialogHeader>
          {selected && (
            <div className="space-y-4 text-sm">
              <div className="grid grid-cols-2 gap-3">
                <Info
                  l="Name"
                  v={`${selected.legal_first_name ?? ""} ${selected.legal_last_name ?? ""}`}
                />
                <Info l="DOB" v={selected.date_of_birth} />
                <Info l="Email" v={selected.email} />
                <Info l="Phone" v={selected.phone} />
                <Info l="Occupation" v={selected.occupation} />
                <Info l="Source of funds" v={selected.source_of_funds} />
                <Info
                  l="Address"
                  v={`${selected.address_line1 ?? ""}, ${selected.city ?? ""}, ${selected.province_state ?? ""} ${selected.postal_code ?? ""}`}
                />
                <Info l="Country" v={selected.country} />
                <Info l="Expected monthly" v={`${selected.expected_monthly_volume} CAD`} />
              </div>

              <div className="rounded-lg border border-border p-3">
                <div className="font-medium">Risk assessment</div>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  <div>
                    <Label className="text-xs">Risk level</Label>
                    <Select value={riskLevel} onValueChange={setRiskLevel}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {["low", "medium", "high", "blocked"].map((x) => (
                          <SelectItem key={x} value={x}>
                            {x}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label className="text-xs">Score (0-100)</Label>
                    <Input
                      type="number"
                      value={riskScore}
                      onChange={(e) => setRiskScore(e.target.value)}
                    />
                  </div>
                  <div className="flex items-end">
                    <Button size="sm" variant="outline" onClick={setRisk}>
                      Set risk
                    </Button>
                  </div>
                </div>
              </div>

              <div>
                <Label>Rejection reason (if rejecting)</Label>
                <Textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={2} />
              </div>
              <div className="flex gap-2">
                <Button className="flex-1" onClick={() => approve(selected.id)}>
                  Approve
                </Button>
                <Button
                  className="flex-1"
                  variant="destructive"
                  onClick={() => reject(selected.id)}
                >
                  Reject
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </Card>
  );
}

function Info({ l, v }: { l: string; v: any }) {
  return (
    <div>
      <div className="text-xs text-muted-foreground">{l}</div>
      <div className="font-medium">{v || "—"}</div>
    </div>
  );
}

function DepositsTab({ deposits, reload }: { deposits: any[]; reload: () => void }) {
  const [filter, setFilter] = useState<string>("all");
  const [events, setEvents] = useState<any[]>([]);
  const [docs, setDocs] = useState<any[]>([]);

  async function loadExtras() {
    const [{ data: ev }, { data: dd }] = await Promise.all([
      supabase
        .from("payment_webhook_events")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(50),
      supabase
        .from("deposit_documents")
        .select("*")
        .order("uploaded_at", { ascending: false })
        .limit(50),
    ]);
    setEvents(ev ?? []);
    setDocs(dd ?? []);
  }
  useEffect(() => {
    loadExtras();
  }, [deposits.length]);

  async function rejectDep(id: string) {
    const notes = prompt("Reason for rejection?");
    if (!notes) return;
    const { error } = await supabase.rpc("admin_set_deposit_recon", {
      p_deposit_id: id,
      p_status: "rejected",
      p_bank_confirmation: null as unknown as string,
      p_notes: notes,
    });
    if (error) toast.error(error.message);
    else {
      toast.success("Deposit rejected");
      reload();
    }
  }
  async function needsReview(id: string) {
    const { error } = await supabase.rpc("admin_set_deposit_recon", {
      p_deposit_id: id,
      p_status: "needs_review",
      p_bank_confirmation: null as unknown as string,
      p_notes: null as unknown as string,
    });
    if (error) toast.error(error.message);
    else {
      toast.success("Marked needs review");
      reload();
    }
  }
  async function addBankRef(id: string) {
    const ref = prompt("Bank confirmation number?");
    if (!ref) return;
    const { error } = await supabase.rpc("admin_set_deposit_recon", {
      p_deposit_id: id,
      p_status: null as any,
      p_bank_confirmation: ref,
      p_notes: null as unknown as string,
    });
    if (error) toast.error(error.message);
    else {
      toast.success("Saved");
      reload();
    }
  }
  const filtered = deposits.filter((d) => {
    if (filter === "all") return true;
    if (filter === "pending")
      return (
        d.status !== "confirmed" &&
        d.status !== "rejected" &&
        (d.reconciliation_status ?? "unmatched") === "unmatched"
      );
    return (d.reconciliation_status ?? "unmatched") === filter;
  });

  return (
    <div className="space-y-6">
      <Card className="p-6">
        <div className="mb-4 flex flex-wrap items-center gap-2">
          {["all", "pending", "matched", "needs_review", "confirmed", "rejected"].map((f) => (
            <Button
              key={f}
              size="sm"
              variant={filter === f ? "default" : "outline"}
              onClick={() => setFilter(f)}
              className="capitalize"
            >
              {f.replace(/_/g, " ")}
            </Button>
          ))}
        </div>
        <p className="mb-3 text-sm text-muted-foreground">
          Manual deposit confirmation is disabled: a bank reference or an admin click does not
          verify received funds. Review and reconciliation remain available, but customer credits
          require verified payment evidence.
        </p>
        {filtered.length === 0 ? (
          <p className="text-muted-foreground">No deposits.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="py-2">Reference</th>
                  <th>Sender</th>
                  <th>Amount</th>
                  <th>CCT</th>
                  <th>Status</th>
                  <th>Recon</th>
                  <th>Bank #</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((d) => (
                  <tr key={d.id} className="border-t border-border align-top">
                    <td className="py-3 font-mono text-xs">
                      {d.reference_code}
                      <div className="text-[10px] text-muted-foreground">{d.id.slice(0, 8)}</div>
                    </td>
                    <td className="text-xs">
                      {d.sender_name ?? "—"}
                      <br />
                      <span className="text-muted-foreground">{d.sender_email ?? ""}</span>
                    </td>
                    <td>
                      {d.fiat_amount} {d.fiat_currency}
                    </td>
                    <td>{Number(d.token_amount).toFixed(2)}</td>
                    <td>
                      <Badge
                        variant={
                          d.status === "confirmed"
                            ? "default"
                            : d.status === "rejected"
                              ? "destructive"
                              : "secondary"
                        }
                        className="capitalize"
                      >
                        {d.status.replace(/_/g, " ")}
                      </Badge>
                    </td>
                    <td>
                      <Badge variant="outline" className="capitalize">
                        {(d.reconciliation_status ?? "unmatched").replace(/_/g, " ")}
                      </Badge>
                    </td>
                    <td className="text-xs">{d.bank_confirmation_number ?? "—"}</td>
                    <td className="space-x-1 text-right">
                      {d.status !== "confirmed" && d.status !== "rejected" && (
                        <>
                          <Button size="sm" variant="outline" onClick={() => needsReview(d.id)}>
                            Review
                          </Button>
                          <Button size="sm" variant="outline" onClick={() => addBankRef(d.id)}>
                            Bank#
                          </Button>
                          <Button size="sm" variant="destructive" onClick={() => rejectDep(d.id)}>
                            Reject
                          </Button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card className="p-6">
        <h3 className="text-lg font-semibold text-secondary">Webhook events</h3>
        <p className="mt-1 text-xs text-muted-foreground">
          Inbound provider payloads. Match unmatched events to deposits manually.
        </p>
        {events.length === 0 ? (
          <p className="mt-4 text-sm text-muted-foreground">No webhook events received.</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="py-2">Provider</th>
                  <th>Type</th>
                  <th>External ID</th>
                  <th>Deposit</th>
                  <th>Status</th>
                  <th>Error</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {events.map((e) => (
                  <tr key={e.id} className="border-t border-border">
                    <td className="py-3 text-xs">{e.provider_name}</td>
                    <td className="text-xs">{e.event_type ?? "—"}</td>
                    <td className="font-mono text-[10px]">
                      {e.external_payment_id ?? e.external_event_id ?? "—"}
                    </td>
                    <td className="font-mono text-[10px]">
                      {e.fiat_deposit_id ? e.fiat_deposit_id.slice(0, 8) : "—"}
                    </td>
                    <td>
                      <Badge variant="outline" className="capitalize">
                        {e.status}
                      </Badge>
                    </td>
                    <td className="text-xs text-muted-foreground">{e.error_message ?? ""}</td>
                    <td className="text-right">
                      {!e.fiat_deposit_id && (
                        <span className="text-xs text-muted-foreground">
                          Needs verified provider evidence
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card className="p-6">
        <h3 className="text-lg font-semibold text-secondary">Deposit proofs</h3>
        {docs.length === 0 ? (
          <p className="mt-4 text-sm text-muted-foreground">No uploaded proofs.</p>
        ) : (
          <ul className="mt-4 space-y-2 text-sm">
            {docs.map((d) => (
              <li
                key={d.id}
                className="flex items-center justify-between border-t border-border pt-2"
              >
                <div>
                  <a
                    href={d.file_url}
                    target="_blank"
                    rel="noreferrer"
                    className="font-medium underline"
                  >
                    {d.file_name}
                  </a>
                  <div className="text-xs text-muted-foreground">
                    {d.document_type} · deposit {d.fiat_deposit_id?.slice(0, 8)}
                  </div>
                </div>
                <Badge variant="outline" className="capitalize">
                  {d.status}
                </Badge>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}

function MerchantsTab({ merchants, reload }: { merchants: any[]; reload: () => void }) {
  const [sel, setSel] = useState<any>(null);
  const [settle, setSettle] = useState(false);
  const [cuba, setCuba] = useState(false);
  const [risk, setRisk] = useState("low");
  const [notes, setNotes] = useState("");

  function open(m: any) {
    setSel(m);
    setSettle(m.settlement_allowed);
    setCuba(m.cuba_redemption_allowed);
    setRisk(m.risk_level);
    setNotes(m.due_diligence_notes ?? "");
  }
  async function approve(id: string) {
    const { error } = await supabase.rpc("approve_merchant", { p_merchant_id: id });
    if (error) toast.error(error.message);
    else {
      toast.success("Merchant approved");
      setSel(null);
      reload();
    }
  }
  async function suspend(id: string) {
    const reason = prompt("Reason?");
    if (!reason) return;
    const { error } = await supabase.rpc("suspend_merchant", {
      p_merchant_id: id,
      p_reason: reason,
    });
    if (error) toast.error(error.message);
    else {
      toast.success("Merchant suspended");
      setSel(null);
      reload();
    }
  }
  async function saveCompliance() {
    if (!sel) return;
    const { error } = await supabase.rpc("set_merchant_compliance", {
      p_merchant_id: sel.id,
      p_settlement: settle,
      p_cuba: cuba,
      p_risk: risk as any,
      p_notes: notes,
    });
    if (error) toast.error(error.message);
    else {
      toast.success("Saved");
      reload();
    }
  }

  return (
    <Card className="p-6">
      {merchants.length === 0 ? (
        <p className="text-muted-foreground">No merchants.</p>
      ) : (
        <table className="w-full text-sm">
          <thead className="text-left text-xs uppercase text-muted-foreground">
            <tr>
              <th className="py-2">Business</th>
              <th>Country</th>
              <th>Settle</th>
              <th>Cuba</th>
              <th>Risk</th>
              <th>Status</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {merchants.map((m) => (
              <tr key={m.id} className="border-t border-border">
                <td className="py-3 font-medium">
                  {m.business_name}
                  <br />
                  <span className="text-xs text-muted-foreground">{m.contact_email}</span>
                </td>
                <td>{m.country}</td>
                <td>{m.settlement_allowed ? "✓" : "—"}</td>
                <td>{m.cuba_redemption_allowed ? "✓" : "—"}</td>
                <td>
                  <Badge variant="outline" className="capitalize">
                    {m.risk_level}
                  </Badge>
                </td>
                <td>
                  <Badge
                    variant={
                      m.status === "approved"
                        ? "default"
                        : m.status === "suspended"
                          ? "destructive"
                          : "secondary"
                    }
                    className="capitalize"
                  >
                    {m.status}
                  </Badge>
                </td>
                <td className="text-right">
                  <Button size="sm" variant="outline" onClick={() => open(m)}>
                    Review
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <Dialog open={!!sel} onOpenChange={(o) => !o && setSel(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Merchant review</DialogTitle>
          </DialogHeader>
          {sel && (
            <div className="space-y-4 text-sm">
              <div className="grid grid-cols-2 gap-3">
                <Info l="Legal name" v={sel.legal_business_name} />
                <Info l="Trade name" v={sel.trade_name} />
                <Info l="Type" v={sel.business_type} />
                <Info l="Country/City" v={`${sel.country}, ${sel.city ?? ""}`} />
                <Info l="Address" v={sel.business_address} />
                <Info l="Contact" v={`${sel.contact_name ?? ""} · ${sel.contact_phone ?? ""}`} />
              </div>
              <Info l="Description" v={sel.description} />

              <div className="rounded-lg border border-border p-3 space-y-3">
                <div className="font-medium">Compliance controls</div>
                <div className="flex items-center justify-between">
                  <Label>Settlement allowed</Label>
                  <Switch checked={settle} onCheckedChange={setSettle} />
                </div>
                <div className="flex items-center justify-between">
                  <Label>Cuba redemption allowed</Label>
                  <Switch checked={cuba} onCheckedChange={setCuba} />
                </div>
                <div>
                  <Label>Risk level</Label>
                  <Select value={risk} onValueChange={setRisk}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {["low", "medium", "high", "blocked"].map((x) => (
                        <SelectItem key={x} value={x}>
                          {x}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Due diligence notes</Label>
                  <Textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} />
                </div>
                <Button size="sm" onClick={saveCompliance}>
                  Save compliance
                </Button>
              </div>

              <div className="flex gap-2">
                {sel.status === "pending" && (
                  <Button className="flex-1" onClick={() => approve(sel.id)}>
                    Approve
                  </Button>
                )}
                <Button className="flex-1" variant="destructive" onClick={() => suspend(sel.id)}>
                  Suspend
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </Card>
  );
}

function OrdersTab({ orders }: { orders: any[] }) {
  return (
    <Card className="p-6">
      {orders.length === 0 ? (
        <p className="text-muted-foreground">No orders.</p>
      ) : (
        <table className="w-full text-sm">
          <thead className="text-left text-xs uppercase text-muted-foreground">
            <tr>
              <th className="py-2">Order</th>
              <th>Total</th>
              <th>Status</th>
              <th>Date</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o.id} className="border-t border-border">
                <td className="py-3 font-mono text-xs">{o.id.slice(0, 8)}</td>
                <td>{Number(o.total_cct).toFixed(2)} CCT</td>
                <td>
                  <Badge variant="outline" className="capitalize">
                    {o.status}
                  </Badge>
                </td>
                <td className="text-xs text-muted-foreground">
                  {new Date(o.created_at).toLocaleString()}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Card>
  );
}

function FlagsTab({ flags, reload }: { flags: any[]; reload: () => void }) {
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({
    user_id: "",
    merchant_id: "",
    flag_type: "manual_review",
    severity: "medium",
    title: "",
    description: "",
  });
  async function create() {
    const { error } = await supabase.rpc("create_compliance_flag", {
      p_user_id: (f.user_id || null) as any,
      p_merchant_id: (f.merchant_id || null) as any,
      p_flag_type: f.flag_type,
      p_severity: f.severity as any,
      p_title: f.title,
      p_description: f.description,
    });
    if (error) toast.error(error.message);
    else {
      toast.success("Flag created");
      setOpen(false);
      reload();
    }
  }
  async function resolve(id: string, status: string) {
    const { error } = await supabase
      .from("compliance_flags")
      .update({ status: status as any, resolved_at: new Date().toISOString() })
      .eq("id", id);
    if (error) toast.error(error.message);
    else reload();
  }
  return (
    <Card className="p-6">
      <div className="mb-4 flex justify-end">
        <Button size="sm" onClick={() => setOpen(true)}>
          New flag
        </Button>
      </div>
      {flags.length === 0 ? (
        <p className="text-muted-foreground">No flags.</p>
      ) : (
        <ul className="divide-y divide-border text-sm">
          {flags.map((x) => (
            <li key={x.id} className="flex items-center justify-between py-3">
              <div>
                <div className="flex items-center gap-2">
                  <Badge
                    variant={
                      x.severity === "critical" || x.severity === "high" ? "destructive" : "outline"
                    }
                    className="capitalize"
                  >
                    {x.severity}
                  </Badge>
                  <span className="font-medium">{x.title}</span>
                </div>
                <div className="text-xs text-muted-foreground">{x.description}</div>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="secondary" className="capitalize">
                  {x.status}
                </Badge>
                {x.status === "open" && (
                  <Button size="sm" variant="outline" onClick={() => resolve(x.id, "resolved")}>
                    Resolve
                  </Button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>New compliance flag</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 text-sm">
            <div>
              <Label>User ID (optional)</Label>
              <Input value={f.user_id} onChange={(e) => setF({ ...f, user_id: e.target.value })} />
            </div>
            <div>
              <Label>Merchant ID (optional)</Label>
              <Input
                value={f.merchant_id}
                onChange={(e) => setF({ ...f, merchant_id: e.target.value })}
              />
            </div>
            <div>
              <Label>Type</Label>
              <Input
                value={f.flag_type}
                onChange={(e) => setF({ ...f, flag_type: e.target.value })}
              />
            </div>
            <div>
              <Label>Severity</Label>
              <Select value={f.severity} onValueChange={(v) => setF({ ...f, severity: v })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {["low", "medium", "high", "critical"].map((x) => (
                    <SelectItem key={x} value={x}>
                      {x}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Title</Label>
              <Input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} />
            </div>
            <div>
              <Label>Description</Label>
              <Textarea
                rows={3}
                value={f.description}
                onChange={(e) => setF({ ...f, description: e.target.value })}
              />
            </div>
            <Button onClick={create} className="w-full">
              Create flag
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </Card>
  );
}

function AuditTab({ audit }: { audit: any[] }) {
  return (
    <Card className="p-6">
      {audit.length === 0 ? (
        <p className="text-muted-foreground">No actions logged.</p>
      ) : (
        <ul className="divide-y divide-border text-sm">
          {audit.map((a) => (
            <li key={a.id} className="py-3">
              <div className="font-medium">{a.action}</div>
              <div className="text-xs text-muted-foreground">
                {new Date(a.created_at).toLocaleString()} · {a.target_table}/
                {a.target_id?.slice(0, 8)}
              </div>
              {a.details && (
                <pre className="mt-1 overflow-x-auto rounded bg-muted p-2 text-xs">
                  {JSON.stringify(a.details)}
                </pre>
              )}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

function SettingsTab({
  rates,
  settings,
  reload,
}: {
  rates: any[];
  settings: any[];
  reload: () => void;
}) {
  const settingsMap = Object.fromEntries((settings ?? []).map((s) => [s.key, s.value]));
  const [cv, setCv] = useState({
    cct_to_ccpt_rate: String(settingsMap.cct_to_ccpt_rate ?? 1),
    ccpt_conversion_enabled: settingsMap.ccpt_conversion_enabled !== false,
    max_daily_conversion: String(settingsMap.max_daily_conversion ?? 100000),
    refund_approval_required: settingsMap.refund_approval_required !== false,
  });
  async function saveSetting(key: string, value: any) {
    const { error } = await supabase.rpc("set_app_setting", { p_key: key, p_value: value });
    if (error) toast.error(error.message);
    else {
      toast.success(`${key} saved`);
      reload();
    }
  }
  const [r, setR] = useState({ fiat_currency: "CAD", token: "CCT", rate: "280" });
  async function add() {
    const { error } = await supabase.from("exchange_rates").insert({
      fiat_currency: r.fiat_currency,
      token: r.token as any,
      rate: Number(r.rate),
      active: true,
    });
    if (error) toast.error(error.message);
    else {
      toast.success("Rate added");
      reload();
    }
  }
  async function toggle(id: string, active: boolean) {
    await supabase.from("exchange_rates").update({ active }).eq("id", id);
    reload();
  }
  return (
    <Card className="p-6 space-y-6">
      <div>
        <h3 className="font-semibold text-secondary">Exchange rates</h3>
        <ul className="mt-3 divide-y divide-border text-sm">
          {rates.map((x) => (
            <li key={x.id} className="flex items-center justify-between py-2">
              <div>
                1 {x.fiat_currency} ={" "}
                <span className="font-semibold">
                  {Number(x.rate).toFixed(2)} {x.token}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Switch checked={x.active} onCheckedChange={(v) => toggle(x.id, v)} />
                <span className="text-xs">{x.active ? "Active" : "Off"}</span>
              </div>
            </li>
          ))}
        </ul>
        <div className="mt-4 grid grid-cols-4 gap-2">
          <div>
            <Label>Currency</Label>
            <Select value={r.fiat_currency} onValueChange={(v) => setR({ ...r, fiat_currency: v })}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {["CAD", "USD", "EUR"].map((x) => (
                  <SelectItem key={x} value={x}>
                    {x}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Token</Label>
            <Select value={r.token} onValueChange={(v) => setR({ ...r, token: v })}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {["CCT", "CCPT"].map((x) => (
                  <SelectItem key={x} value={x}>
                    {x}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Rate</Label>
            <Input
              type="number"
              value={r.rate}
              onChange={(e) => setR({ ...r, rate: e.target.value })}
            />
          </div>
          <div className="flex items-end">
            <Button onClick={add}>Add</Button>
          </div>
        </div>
      </div>

      <div className="rounded-lg border border-border p-4 space-y-3">
        <h3 className="font-semibold text-secondary">CCT → CCPT conversion</h3>
        <div className="grid grid-cols-2 gap-3 text-sm">
          <div>
            <Label>Conversion rate (1 CCT = X CCPT)</Label>
            <div className="flex gap-2">
              <Input
                type="number"
                step="0.01"
                value={cv.cct_to_ccpt_rate}
                onChange={(e) => setCv({ ...cv, cct_to_ccpt_rate: e.target.value })}
              />
              <Button
                size="sm"
                onClick={() => saveSetting("cct_to_ccpt_rate", Number(cv.cct_to_ccpt_rate))}
              >
                Save
              </Button>
            </div>
          </div>
          <div>
            <Label>Max daily conversion</Label>
            <div className="flex gap-2">
              <Input
                type="number"
                value={cv.max_daily_conversion}
                onChange={(e) => setCv({ ...cv, max_daily_conversion: e.target.value })}
              />
              <Button
                size="sm"
                onClick={() => saveSetting("max_daily_conversion", Number(cv.max_daily_conversion))}
              >
                Save
              </Button>
            </div>
          </div>
          <div className="flex items-center justify-between">
            <Label>Conversion enabled</Label>
            <Switch
              checked={cv.ccpt_conversion_enabled}
              onCheckedChange={(v) => {
                setCv({ ...cv, ccpt_conversion_enabled: v });
                saveSetting("ccpt_conversion_enabled", v);
              }}
            />
          </div>
          <div className="flex items-center justify-between">
            <Label>Refund approval required</Label>
            <Switch
              checked={cv.refund_approval_required}
              onCheckedChange={(v) => {
                setCv({ ...cv, refund_approval_required: v });
                saveSetting("refund_approval_required", v);
              }}
            />
          </div>
        </div>
      </div>

      <UserLimitsForm />
    </Card>
  );
}

function RefundsTab({ refunds, reload }: { refunds: any[]; reload: () => void }) {
  async function approve(id: string) {
    const notes = prompt("Admin notes (optional)?") ?? "";
    const { error } = await supabase.rpc("approve_refund", {
      p_refund_id: id,
      p_admin_notes: notes,
    });
    if (error) toast.error(error.message);
    else {
      toast.success("Refund approved");
      reload();
    }
  }
  async function reject(id: string) {
    const notes = prompt("Reason for rejection?");
    if (!notes) return;
    const { error } = await supabase.rpc("reject_refund", {
      p_refund_id: id,
      p_admin_notes: notes,
    });
    if (error) toast.error(error.message);
    else {
      toast.success("Refund rejected");
      reload();
    }
  }
  return (
    <Card className="p-6">
      {refunds.length === 0 ? (
        <p className="text-muted-foreground">No refunds.</p>
      ) : (
        <ul className="divide-y divide-border text-sm">
          {refunds.map((r) => (
            <li key={r.id} className="py-3">
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-mono text-xs">order #{r.order_id.slice(0, 8)}</div>
                  <div className="font-medium">
                    {Number(r.amount).toFixed(2)} {r.token_symbol}
                  </div>
                  {r.reason && (
                    <div className="text-xs text-muted-foreground">Reason: {r.reason}</div>
                  )}
                  {r.merchant_notes && <div className="text-xs">Merchant: {r.merchant_notes}</div>}
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="capitalize">
                    {r.status}
                  </Badge>
                  {r.status === "requested" && (
                    <>
                      <Button size="sm" onClick={() => approve(r.id)}>
                        Approve
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => reject(r.id)}>
                        Reject
                      </Button>
                    </>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

function DisputesTab({ disputes, reload }: { disputes: any[]; reload: () => void }) {
  async function resolve(id: string, status: "resolved" | "rejected") {
    const note = prompt(`Resolution note for ${status}?`) ?? "";
    const { error } = await supabase.rpc("resolve_dispute", {
      p_dispute_id: id,
      p_status: status as any,
      p_resolution: note,
    });
    if (error) toast.error(error.message);
    else {
      toast.success(`Dispute ${status}`);
      reload();
    }
  }
  async function escalate(id: string) {
    const { error } = await supabase.rpc("resolve_dispute", {
      p_dispute_id: id,
      p_status: "admin_review" as any,
      p_resolution: "Escalated to admin review",
    });
    if (error) toast.error(error.message);
    else {
      toast.success("Escalated");
      reload();
    }
  }
  return (
    <Card className="p-6">
      {disputes.length === 0 ? (
        <p className="text-muted-foreground">No disputes.</p>
      ) : (
        <ul className="divide-y divide-border text-sm">
          {disputes.map((d) => (
            <li key={d.id} className="py-3">
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-mono text-xs">order #{d.order_id.slice(0, 8)}</div>
                  <div className="font-medium">{d.reason}</div>
                  {d.customer_message && (
                    <div className="text-xs">
                      <b>Customer:</b> {d.customer_message}
                    </div>
                  )}
                  {d.merchant_response && (
                    <div className="text-xs">
                      <b>Merchant:</b> {d.merchant_response}
                    </div>
                  )}
                  {d.admin_resolution && (
                    <div className="text-xs">
                      <b>Admin:</b> {d.admin_resolution}
                    </div>
                  )}
                </div>
                <div className="flex flex-col items-end gap-2">
                  <Badge variant="outline" className="capitalize">
                    {d.status.replace(/_/g, " ")}
                  </Badge>
                  {!["resolved", "rejected"].includes(d.status) && (
                    <div className="flex gap-1">
                      <Button size="sm" onClick={() => resolve(d.id, "resolved")}>
                        Resolve
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => resolve(d.id, "rejected")}>
                        Reject
                      </Button>
                      {d.status !== "admin_review" && (
                        <Button size="sm" variant="ghost" onClick={() => escalate(d.id)}>
                          Escalate
                        </Button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

function ConversionsTab({ conversions }: { conversions: any[] }) {
  return (
    <Card className="p-6">
      {conversions.length === 0 ? (
        <p className="text-muted-foreground">No conversions.</p>
      ) : (
        <table className="w-full text-sm">
          <thead className="text-left text-xs uppercase text-muted-foreground">
            <tr>
              <th className="py-2">Date</th>
              <th>User</th>
              <th>From</th>
              <th>To</th>
              <th>Rate</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {conversions.map((c) => (
              <tr key={c.id} className="border-t border-border">
                <td className="py-3 text-xs">{new Date(c.created_at).toLocaleString()}</td>
                <td className="font-mono text-xs">{c.user_id.slice(0, 8)}</td>
                <td>
                  {Number(c.from_amount).toFixed(2)} {c.from_token}
                </td>
                <td>
                  {Number(c.to_amount).toFixed(2)} {c.to_token}
                </td>
                <td>{Number(c.conversion_rate).toFixed(4)}</td>
                <td>
                  <Badge variant="outline" className="capitalize">
                    {c.status}
                  </Badge>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Card>
  );
}

function UserLimitsForm() {
  const [f, setF] = useState({ user_id: "", daily: "2500", monthly: "25000", single: "2500" });
  async function save() {
    const { error } = await supabase.rpc("upsert_user_limits", {
      p_user_id: f.user_id,
      p_daily: Number(f.daily),
      p_monthly: Number(f.monthly),
      p_single: Number(f.single),
    });
    if (error) toast.error(error.message);
    else toast.success("Limits saved");
  }
  return (
    <div>
      <h3 className="font-semibold text-secondary">User limits</h3>
      <div className="mt-3 grid grid-cols-5 gap-2 text-sm">
        <div>
          <Label>User ID</Label>
          <Input value={f.user_id} onChange={(e) => setF({ ...f, user_id: e.target.value })} />
        </div>
        <div>
          <Label>Daily</Label>
          <Input
            type="number"
            value={f.daily}
            onChange={(e) => setF({ ...f, daily: e.target.value })}
          />
        </div>
        <div>
          <Label>Monthly</Label>
          <Input
            type="number"
            value={f.monthly}
            onChange={(e) => setF({ ...f, monthly: e.target.value })}
          />
        </div>
        <div>
          <Label>Single tx</Label>
          <Input
            type="number"
            value={f.single}
            onChange={(e) => setF({ ...f, single: e.target.value })}
          />
        </div>
        <div className="flex items-end">
          <Button onClick={save}>Save</Button>
        </div>
      </div>
    </div>
  );
}

function FraudTab({ fraud, reload }: any) {
  const sevColor: Record<string, string> = {
    low: "bg-muted text-foreground",
    medium: "bg-amber-100 text-amber-900",
    high: "bg-orange-100 text-orange-900",
    critical: "bg-destructive/15 text-destructive",
  };
  async function review(id: string, status: "reviewed" | "dismissed") {
    const { error } = await supabase.rpc("review_fraud_event", {
      p_id: id,
      p_status: status,
      p_notes: "",
    });
    if (error) toast.error(error.message);
    else {
      toast.success("Updated");
      reload();
    }
  }
  async function block(userId: string) {
    if (!userId) return;
    const reason = prompt("Reason for blocking this user?") || "Fraud review";
    const { error } = await supabase.rpc("set_user_blocked", {
      p_user_id: userId,
      p_blocked: true,
      p_reason: reason,
    });
    if (error) toast.error(error.message);
    else {
      toast.success("User blocked");
      reload();
    }
  }
  async function flag(ev: any) {
    const { error } = await supabase.rpc("create_compliance_flag", {
      p_user_id: ev.user_id,
      p_merchant_id: undefined as unknown as string,
      p_flag_type: ev.event_type,
      p_severity:
        ev.severity === "critical" ? "critical" : ev.severity === "high" ? "high" : "medium",
      p_title: `Flag from fraud event: ${ev.event_type}`,
      p_description: JSON.stringify(ev.metadata ?? {}),
    });
    if (error) toast.error(error.message);
    else toast.success("Flag created");
  }
  return (
    <div>
      <h3 className="font-semibold text-secondary">Fraud events</h3>
      {fraud.length === 0 ? (
        <p className="mt-3 text-sm text-muted-foreground">No events.</p>
      ) : (
        <div className="mt-3 space-y-2">
          {fraud.map((ev: any) => (
            <div key={ev.id} className="rounded-md border border-border bg-card p-3 text-sm">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded px-2 py-0.5 text-xs font-medium ${sevColor[ev.severity]}`}
                  >
                    {ev.severity}
                  </span>
                  <span className="font-medium">{ev.event_type}</span>
                  <span className="text-xs uppercase text-muted-foreground">{ev.status}</span>
                </div>
                <span className="text-xs text-muted-foreground">
                  {new Date(ev.created_at).toLocaleString()}
                </span>
              </div>
              {ev.user_id && (
                <div className="mt-1 font-mono text-xs text-muted-foreground">
                  user: {ev.user_id}
                </div>
              )}
              {ev.metadata && (
                <pre className="mt-1 overflow-x-auto rounded bg-muted p-2 text-xs">
                  {JSON.stringify(ev.metadata, null, 2)}
                </pre>
              )}
              {ev.status === "open" && (
                <div className="mt-2 flex flex-wrap gap-2">
                  <Button size="sm" variant="outline" onClick={() => review(ev.id, "reviewed")}>
                    Mark reviewed
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => review(ev.id, "dismissed")}>
                    Dismiss
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => flag(ev)}>
                    Create flag
                  </Button>
                  {ev.user_id && (
                    <Button size="sm" variant="destructive" onClick={() => block(ev.user_id)}>
                      Block user
                    </Button>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
