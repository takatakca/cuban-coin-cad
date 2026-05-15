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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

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
      supabase.from("fiat_deposits").select("*").order("created_at", { ascending: false }).limit(100),
      supabase.from("merchants").select("*").order("created_at", { ascending: false }).limit(100),
      supabase.from("admin_audit_logs").select("*").order("created_at", { ascending: false }).limit(100),
      supabase.from("kyc_cases").select("*").in("status", ["pending", "in_review", "approved", "rejected"]).order("submitted_at", { ascending: false }).limit(100),
      supabase.from("compliance_flags").select("*").order("created_at", { ascending: false }).limit(100),
      supabase.from("exchange_rates").select("*").order("created_at", { ascending: false }),
      supabase.from("orders").select("*").order("created_at", { ascending: false }).limit(50),
      supabase.from("fraud_events").select("*").order("created_at", { ascending: false }).limit(100),
      supabase.from("refunds").select("*").order("created_at", { ascending: false }).limit(100),
      supabase.from("disputes").select("*").order("created_at", { ascending: false }).limit(100),
      supabase.from("token_conversions").select("*").order("created_at", { ascending: false }).limit(100),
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

  useEffect(() => { load(); }, []);

  const pendingDeposits = deposits.filter((d) => d.status !== "confirmed" && d.status !== "rejected").length;
  const pendingMerchants = merchants.filter((m) => m.status === "pending").length;
  const pendingKyc = kycCases.filter((k) => k.status === "pending" || k.status === "in_review").length;
  const openFlags = flags.filter((f) => f.status === "open").length;

  return (
    <SiteLayout>
      <div className="container mx-auto px-4 py-12">
        <h1 className="text-3xl font-bold text-secondary">Admin console</h1>
        <p className="mt-1 text-muted-foreground">Compliance, deposits, merchants, KYC, and audit.</p>

        <div className="mt-6 grid gap-3 md:grid-cols-4">
          <Stat label="Pending deposits" value={pendingDeposits} />
          <Stat label="Pending KYC" value={pendingKyc} />
          <Stat label="Pending merchants" value={pendingMerchants} />
          <Stat label="Open flags" value={openFlags} />
        </div>

        <Tabs defaultValue="kyc" className="mt-8">
          <TabsList className="flex-wrap">
            <TabsTrigger value="kyc">KYC</TabsTrigger>
            <TabsTrigger value="deposits">Deposits</TabsTrigger>
            <TabsTrigger value="merchants">Merchants</TabsTrigger>
            <TabsTrigger value="orders">Orders</TabsTrigger>
            <TabsTrigger value="refunds">Refunds</TabsTrigger>
            <TabsTrigger value="disputes">Disputes</TabsTrigger>
            <TabsTrigger value="conversions">Conversions</TabsTrigger>
            <TabsTrigger value="flags">Flags</TabsTrigger>
            <TabsTrigger value="fraud">Fraud</TabsTrigger>
            <TabsTrigger value="audit">Audit</TabsTrigger>
            <TabsTrigger value="settings">Settings</TabsTrigger>
          </TabsList>

          <TabsContent value="kyc" className="mt-6"><KycTab cases={kycCases} reload={load} /></TabsContent>
          <TabsContent value="deposits" className="mt-6"><DepositsTab deposits={deposits} reload={load} /></TabsContent>
          <TabsContent value="merchants" className="mt-6"><MerchantsTab merchants={merchants} reload={load} /></TabsContent>
          <TabsContent value="orders" className="mt-6"><OrdersTab orders={orders} /></TabsContent>
          <TabsContent value="refunds" className="mt-6"><RefundsTab refunds={refunds} reload={load} /></TabsContent>
          <TabsContent value="disputes" className="mt-6"><DisputesTab disputes={disputes} reload={load} /></TabsContent>
          <TabsContent value="conversions" className="mt-6"><ConversionsTab conversions={conversions} /></TabsContent>
          <TabsContent value="flags" className="mt-6"><FlagsTab flags={flags} reload={load} /></TabsContent>
          <TabsContent value="fraud" className="mt-6"><FraudTab fraud={fraud} reload={load} /></TabsContent>
          <TabsContent value="audit" className="mt-6"><AuditTab audit={audit} /></TabsContent>
          <TabsContent value="settings" className="mt-6"><SettingsTab rates={rates} settings={settings} reload={load} /></TabsContent>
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
    if (error) toast.error(error.message); else { toast.success("KYC approved"); setSelected(null); reload(); }
  }
  async function reject(id: string) {
    if (!reason) return toast.error("Provide a reason");
    const { error } = await supabase.rpc("reject_kyc_case", { p_kyc_case_id: id, p_reason: reason });
    if (error) toast.error(error.message); else { toast.success("KYC rejected"); setSelected(null); setReason(""); reload(); }
  }
  async function setRisk() {
    if (!selected) return;
    const { error } = await supabase.rpc("set_user_risk_level", {
      p_user_id: selected.user_id, p_risk_level: riskLevel as any, p_risk_score: Number(riskScore),
    });
    if (error) toast.error(error.message); else { toast.success("Risk updated"); reload(); }
  }

  return (
    <Card className="p-6">
      {cases.length === 0 ? <p className="text-muted-foreground">No KYC submissions.</p> : (
        <table className="w-full text-sm">
          <thead className="text-left text-xs uppercase text-muted-foreground">
            <tr><th className="py-2">Name</th><th>Country</th><th>Submitted</th><th>Risk</th><th>Status</th><th></th></tr>
          </thead>
          <tbody>
            {cases.map((k) => (
              <tr key={k.id} className="border-t border-border">
                <td className="py-3">{k.legal_first_name} {k.legal_last_name}</td>
                <td>{k.country}</td>
                <td className="text-xs">{k.submitted_at ? new Date(k.submitted_at).toLocaleDateString() : "—"}</td>
                <td><Badge variant="outline" className="capitalize">{k.risk_level}</Badge></td>
                <td><Badge variant={k.status === "approved" ? "default" : k.status === "rejected" ? "destructive" : "secondary"} className="capitalize">{k.status.replace(/_/g, " ")}</Badge></td>
                <td className="text-right"><Button size="sm" variant="outline" onClick={() => { setSelected(k); setRiskLevel(k.risk_level); setRiskScore(String(k.risk_score)); }}>Review</Button></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <Dialog open={!!selected} onOpenChange={(o) => !o && setSelected(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader><DialogTitle>KYC Case Review</DialogTitle></DialogHeader>
          {selected && (
            <div className="space-y-4 text-sm">
              <div className="grid grid-cols-2 gap-3">
                <Info l="Name" v={`${selected.legal_first_name ?? ""} ${selected.legal_last_name ?? ""}`} />
                <Info l="DOB" v={selected.date_of_birth} />
                <Info l="Email" v={selected.email} />
                <Info l="Phone" v={selected.phone} />
                <Info l="Occupation" v={selected.occupation} />
                <Info l="Source of funds" v={selected.source_of_funds} />
                <Info l="Address" v={`${selected.address_line1 ?? ""}, ${selected.city ?? ""}, ${selected.province_state ?? ""} ${selected.postal_code ?? ""}`} />
                <Info l="Country" v={selected.country} />
                <Info l="Expected monthly" v={`${selected.expected_monthly_volume} CAD`} />
              </div>

              <div className="rounded-lg border border-border p-3">
                <div className="font-medium">Risk assessment</div>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  <div>
                    <Label className="text-xs">Risk level</Label>
                    <Select value={riskLevel} onValueChange={setRiskLevel}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {["low","medium","high","blocked"].map(x => <SelectItem key={x} value={x}>{x}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label className="text-xs">Score (0-100)</Label>
                    <Input type="number" value={riskScore} onChange={(e) => setRiskScore(e.target.value)} />
                  </div>
                  <div className="flex items-end"><Button size="sm" variant="outline" onClick={setRisk}>Set risk</Button></div>
                </div>
              </div>

              <div>
                <Label>Rejection reason (if rejecting)</Label>
                <Textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={2} />
              </div>
              <div className="flex gap-2">
                <Button className="flex-1" onClick={() => approve(selected.id)}>Approve</Button>
                <Button className="flex-1" variant="destructive" onClick={() => reject(selected.id)}>Reject</Button>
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
  async function confirmDep(id: string) {
    const { error } = await supabase.rpc("confirm_deposit", { p_deposit_id: id });
    if (error) toast.error(error.message); else { toast.success("Deposit confirmed"); reload(); }
  }
  async function rejectDep(id: string) {
    const notes = prompt("Reason for rejection?");
    if (!notes) return;
    const { error } = await supabase.from("fiat_deposits").update({ status: "rejected", admin_notes: notes }).eq("id", id);
    if (error) toast.error(error.message); else { toast.success("Deposit rejected"); reload(); }
  }
  return (
    <Card className="p-6">
      {deposits.length === 0 ? <p className="text-muted-foreground">No deposits.</p> : (
        <table className="w-full text-sm">
          <thead className="text-left text-xs uppercase text-muted-foreground">
            <tr><th className="py-2">Reference</th><th>Sender</th><th>Amount</th><th>CCT</th><th>Status</th><th></th></tr>
          </thead>
          <tbody>
            {deposits.map((d) => (
              <tr key={d.id} className="border-t border-border">
                <td className="py-3 font-mono text-xs">{d.reference_code}</td>
                <td className="text-xs">{d.sender_name ?? "—"}<br /><span className="text-muted-foreground">{d.sender_email ?? ""}</span></td>
                <td>{d.fiat_amount} {d.fiat_currency}</td>
                <td>{Number(d.token_amount).toFixed(2)}</td>
                <td><Badge variant={d.status === "confirmed" ? "default" : d.status === "rejected" ? "destructive" : "secondary"} className="capitalize">{d.status.replace(/_/g, " ")}</Badge></td>
                <td className="space-x-1 text-right">
                  {d.status !== "confirmed" && d.status !== "rejected" && (
                    <>
                      <Button size="sm" onClick={() => confirmDep(d.id)}>Confirm</Button>
                      <Button size="sm" variant="outline" onClick={() => rejectDep(d.id)}>Reject</Button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Card>
  );
}

function MerchantsTab({ merchants, reload }: { merchants: any[]; reload: () => void }) {
  const [sel, setSel] = useState<any>(null);
  const [settle, setSettle] = useState(false);
  const [cuba, setCuba] = useState(false);
  const [risk, setRisk] = useState("low");
  const [notes, setNotes] = useState("");

  function open(m: any) {
    setSel(m); setSettle(m.settlement_allowed); setCuba(m.cuba_redemption_allowed); setRisk(m.risk_level); setNotes(m.due_diligence_notes ?? "");
  }
  async function approve(id: string) {
    const { error } = await supabase.rpc("approve_merchant", { p_merchant_id: id });
    if (error) toast.error(error.message); else { toast.success("Merchant approved"); setSel(null); reload(); }
  }
  async function suspend(id: string) {
    const reason = prompt("Reason?");
    if (!reason) return;
    const { error } = await supabase.rpc("suspend_merchant", { p_merchant_id: id, p_reason: reason });
    if (error) toast.error(error.message); else { toast.success("Merchant suspended"); setSel(null); reload(); }
  }
  async function saveCompliance() {
    if (!sel) return;
    const { error } = await supabase.rpc("set_merchant_compliance", {
      p_merchant_id: sel.id, p_settlement: settle, p_cuba: cuba, p_risk: risk as any, p_notes: notes,
    });
    if (error) toast.error(error.message); else { toast.success("Saved"); reload(); }
  }

  return (
    <Card className="p-6">
      {merchants.length === 0 ? <p className="text-muted-foreground">No merchants.</p> : (
        <table className="w-full text-sm">
          <thead className="text-left text-xs uppercase text-muted-foreground">
            <tr><th className="py-2">Business</th><th>Country</th><th>Settle</th><th>Cuba</th><th>Risk</th><th>Status</th><th></th></tr>
          </thead>
          <tbody>
            {merchants.map((m) => (
              <tr key={m.id} className="border-t border-border">
                <td className="py-3 font-medium">{m.business_name}<br /><span className="text-xs text-muted-foreground">{m.contact_email}</span></td>
                <td>{m.country}</td>
                <td>{m.settlement_allowed ? "✓" : "—"}</td>
                <td>{m.cuba_redemption_allowed ? "✓" : "—"}</td>
                <td><Badge variant="outline" className="capitalize">{m.risk_level}</Badge></td>
                <td><Badge variant={m.status === "approved" ? "default" : m.status === "suspended" ? "destructive" : "secondary"} className="capitalize">{m.status}</Badge></td>
                <td className="text-right"><Button size="sm" variant="outline" onClick={() => open(m)}>Review</Button></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <Dialog open={!!sel} onOpenChange={(o) => !o && setSel(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader><DialogTitle>Merchant review</DialogTitle></DialogHeader>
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
                <div className="flex items-center justify-between"><Label>Settlement allowed</Label><Switch checked={settle} onCheckedChange={setSettle} /></div>
                <div className="flex items-center justify-between"><Label>Cuba redemption allowed</Label><Switch checked={cuba} onCheckedChange={setCuba} /></div>
                <div>
                  <Label>Risk level</Label>
                  <Select value={risk} onValueChange={setRisk}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{["low","medium","high","blocked"].map(x => <SelectItem key={x} value={x}>{x}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Due diligence notes</Label>
                  <Textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} />
                </div>
                <Button size="sm" onClick={saveCompliance}>Save compliance</Button>
              </div>

              <div className="flex gap-2">
                {sel.status === "pending" && <Button className="flex-1" onClick={() => approve(sel.id)}>Approve</Button>}
                <Button className="flex-1" variant="destructive" onClick={() => suspend(sel.id)}>Suspend</Button>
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
      {orders.length === 0 ? <p className="text-muted-foreground">No orders.</p> : (
        <table className="w-full text-sm">
          <thead className="text-left text-xs uppercase text-muted-foreground">
            <tr><th className="py-2">Order</th><th>Total</th><th>Status</th><th>Date</th></tr>
          </thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o.id} className="border-t border-border">
                <td className="py-3 font-mono text-xs">{o.id.slice(0, 8)}</td>
                <td>{Number(o.total_cct).toFixed(2)} CCT</td>
                <td><Badge variant="outline" className="capitalize">{o.status}</Badge></td>
                <td className="text-xs text-muted-foreground">{new Date(o.created_at).toLocaleString()}</td>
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
  const [f, setF] = useState({ user_id: "", merchant_id: "", flag_type: "manual_review", severity: "medium", title: "", description: "" });
  async function create() {
    const { error } = await supabase.rpc("create_compliance_flag", {
      p_user_id: (f.user_id || null) as any, p_merchant_id: (f.merchant_id || null) as any,
      p_flag_type: f.flag_type, p_severity: f.severity as any, p_title: f.title, p_description: f.description,
    });
    if (error) toast.error(error.message); else { toast.success("Flag created"); setOpen(false); reload(); }
  }
  async function resolve(id: string, status: string) {
    const { error } = await supabase.from("compliance_flags").update({ status: status as any, resolved_at: new Date().toISOString() }).eq("id", id);
    if (error) toast.error(error.message); else reload();
  }
  return (
    <Card className="p-6">
      <div className="mb-4 flex justify-end"><Button size="sm" onClick={() => setOpen(true)}>New flag</Button></div>
      {flags.length === 0 ? <p className="text-muted-foreground">No flags.</p> : (
        <ul className="divide-y divide-border text-sm">
          {flags.map((x) => (
            <li key={x.id} className="flex items-center justify-between py-3">
              <div>
                <div className="flex items-center gap-2">
                  <Badge variant={x.severity === "critical" || x.severity === "high" ? "destructive" : "outline"} className="capitalize">{x.severity}</Badge>
                  <span className="font-medium">{x.title}</span>
                </div>
                <div className="text-xs text-muted-foreground">{x.description}</div>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="secondary" className="capitalize">{x.status}</Badge>
                {x.status === "open" && <Button size="sm" variant="outline" onClick={() => resolve(x.id, "resolved")}>Resolve</Button>}
              </div>
            </li>
          ))}
        </ul>
      )}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>New compliance flag</DialogTitle></DialogHeader>
          <div className="space-y-3 text-sm">
            <div><Label>User ID (optional)</Label><Input value={f.user_id} onChange={(e) => setF({ ...f, user_id: e.target.value })} /></div>
            <div><Label>Merchant ID (optional)</Label><Input value={f.merchant_id} onChange={(e) => setF({ ...f, merchant_id: e.target.value })} /></div>
            <div><Label>Type</Label><Input value={f.flag_type} onChange={(e) => setF({ ...f, flag_type: e.target.value })} /></div>
            <div>
              <Label>Severity</Label>
              <Select value={f.severity} onValueChange={(v) => setF({ ...f, severity: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{["low","medium","high","critical"].map(x => <SelectItem key={x} value={x}>{x}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div><Label>Title</Label><Input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></div>
            <div><Label>Description</Label><Textarea rows={3} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></div>
            <Button onClick={create} className="w-full">Create flag</Button>
          </div>
        </DialogContent>
      </Dialog>
    </Card>
  );
}

function AuditTab({ audit }: { audit: any[] }) {
  return (
    <Card className="p-6">
      {audit.length === 0 ? <p className="text-muted-foreground">No actions logged.</p> : (
        <ul className="divide-y divide-border text-sm">
          {audit.map((a) => (
            <li key={a.id} className="py-3">
              <div className="font-medium">{a.action}</div>
              <div className="text-xs text-muted-foreground">{new Date(a.created_at).toLocaleString()} · {a.target_table}/{a.target_id?.slice(0, 8)}</div>
              {a.details && <pre className="mt-1 overflow-x-auto rounded bg-muted p-2 text-xs">{JSON.stringify(a.details)}</pre>}
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

function SettingsTab({ rates, settings, reload }: { rates: any[]; settings: any[]; reload: () => void }) {
  const settingsMap = Object.fromEntries((settings ?? []).map((s) => [s.key, s.value]));
  const [cv, setCv] = useState({
    cct_to_ccpt_rate: String(settingsMap.cct_to_ccpt_rate ?? 1),
    ccpt_conversion_enabled: settingsMap.ccpt_conversion_enabled !== false,
    max_daily_conversion: String(settingsMap.max_daily_conversion ?? 100000),
    refund_approval_required: settingsMap.refund_approval_required !== false,
  });
  async function saveSetting(key: string, value: any) {
    const { error } = await supabase.rpc("set_app_setting", { p_key: key, p_value: value });
    if (error) toast.error(error.message); else { toast.success(`${key} saved`); reload(); }
  }
  const [r, setR] = useState({ fiat_currency: "CAD", token: "CCT", rate: "280" });
  async function add() {
    const { error } = await supabase.from("exchange_rates").insert({
      fiat_currency: r.fiat_currency, token: r.token as any, rate: Number(r.rate), active: true,
    });
    if (error) toast.error(error.message); else { toast.success("Rate added"); reload(); }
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
              <div>1 {x.fiat_currency} = <span className="font-semibold">{Number(x.rate).toFixed(2)} {x.token}</span></div>
              <div className="flex items-center gap-2"><Switch checked={x.active} onCheckedChange={(v) => toggle(x.id, v)} /><span className="text-xs">{x.active ? "Active" : "Off"}</span></div>
            </li>
          ))}
        </ul>
        <div className="mt-4 grid grid-cols-4 gap-2">
          <div>
            <Label>Currency</Label>
            <Select value={r.fiat_currency} onValueChange={(v) => setR({ ...r, fiat_currency: v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{["CAD","USD","EUR"].map(x => <SelectItem key={x} value={x}>{x}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div>
            <Label>Token</Label>
            <Select value={r.token} onValueChange={(v) => setR({ ...r, token: v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{["CCT","CCPT"].map(x => <SelectItem key={x} value={x}>{x}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div><Label>Rate</Label><Input type="number" value={r.rate} onChange={(e) => setR({ ...r, rate: e.target.value })} /></div>
          <div className="flex items-end"><Button onClick={add}>Add</Button></div>
        </div>
      </div>
      <UserLimitsForm />
    </Card>
  );
}

function UserLimitsForm() {
  const [f, setF] = useState({ user_id: "", daily: "2500", monthly: "25000", single: "2500" });
  async function save() {
    const { error } = await supabase.rpc("upsert_user_limits", {
      p_user_id: f.user_id, p_daily: Number(f.daily), p_monthly: Number(f.monthly), p_single: Number(f.single),
    });
    if (error) toast.error(error.message); else toast.success("Limits saved");
  }
  return (
    <div>
      <h3 className="font-semibold text-secondary">User limits</h3>
      <div className="mt-3 grid grid-cols-5 gap-2 text-sm">
        <div><Label>User ID</Label><Input value={f.user_id} onChange={(e) => setF({ ...f, user_id: e.target.value })} /></div>
        <div><Label>Daily</Label><Input type="number" value={f.daily} onChange={(e) => setF({ ...f, daily: e.target.value })} /></div>
        <div><Label>Monthly</Label><Input type="number" value={f.monthly} onChange={(e) => setF({ ...f, monthly: e.target.value })} /></div>
        <div><Label>Single tx</Label><Input type="number" value={f.single} onChange={(e) => setF({ ...f, single: e.target.value })} /></div>
        <div className="flex items-end"><Button onClick={save}>Save</Button></div>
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
    const { error } = await supabase.rpc("review_fraud_event", { p_id: id, p_status: status, p_notes: "" });
    if (error) toast.error(error.message); else { toast.success("Updated"); reload(); }
  }
  async function block(userId: string) {
    if (!userId) return;
    const reason = prompt("Reason for blocking this user?") || "Fraud review";
    const { error } = await supabase.rpc("set_user_blocked", { p_user_id: userId, p_blocked: true, p_reason: reason });
    if (error) toast.error(error.message); else { toast.success("User blocked"); reload(); }
  }
  async function flag(ev: any) {
    const { error } = await supabase.rpc("create_compliance_flag", {
      p_user_id: ev.user_id, p_merchant_id: undefined as unknown as string, p_flag_type: ev.event_type,
      p_severity: ev.severity === "critical" ? "critical" : ev.severity === "high" ? "high" : "medium",
      p_title: `Flag from fraud event: ${ev.event_type}`, p_description: JSON.stringify(ev.metadata ?? {}),
    });
    if (error) toast.error(error.message); else toast.success("Flag created");
  }
  return (
    <div>
      <h3 className="font-semibold text-secondary">Fraud events</h3>
      {fraud.length === 0 ? <p className="mt-3 text-sm text-muted-foreground">No events.</p> : (
        <div className="mt-3 space-y-2">
          {fraud.map((ev: any) => (
            <div key={ev.id} className="rounded-md border border-border bg-card p-3 text-sm">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className={`rounded px-2 py-0.5 text-xs font-medium ${sevColor[ev.severity]}`}>{ev.severity}</span>
                  <span className="font-medium">{ev.event_type}</span>
                  <span className="text-xs uppercase text-muted-foreground">{ev.status}</span>
                </div>
                <span className="text-xs text-muted-foreground">{new Date(ev.created_at).toLocaleString()}</span>
              </div>
              {ev.user_id && <div className="mt-1 font-mono text-xs text-muted-foreground">user: {ev.user_id}</div>}
              {ev.metadata && <pre className="mt-1 overflow-x-auto rounded bg-muted p-2 text-xs">{JSON.stringify(ev.metadata, null, 2)}</pre>}
              {ev.status === "open" && (
                <div className="mt-2 flex flex-wrap gap-2">
                  <Button size="sm" variant="outline" onClick={() => review(ev.id, "reviewed")}>Mark reviewed</Button>
                  <Button size="sm" variant="ghost" onClick={() => review(ev.id, "dismissed")}>Dismiss</Button>
                  <Button size="sm" variant="outline" onClick={() => flag(ev)}>Create flag</Button>
                  {ev.user_id && <Button size="sm" variant="destructive" onClick={() => block(ev.user_id)}>Block user</Button>}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
