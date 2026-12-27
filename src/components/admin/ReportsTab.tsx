import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

const sb = supabase as any;

type ReportDef = { key: string; label: string; table: string; dateCol: string };
const REPORTS: ReportDef[] = [
  { key: "deposits", label: "Deposits", table: "fiat_deposits", dateCol: "created_at" },
  {
    key: "token_transactions",
    label: "Token transactions",
    table: "token_transactions",
    dateCol: "created_at",
  },
  { key: "orders", label: "Orders", table: "orders", dateCol: "created_at" },
  { key: "refunds", label: "Refunds", table: "refunds", dateCol: "created_at" },
  { key: "disputes", label: "Disputes", table: "disputes", dateCol: "created_at" },
  { key: "settlements", label: "Settlements", table: "settlement_requests", dateCol: "created_at" },
  { key: "kyc_cases", label: "KYC cases", table: "kyc_cases", dateCol: "created_at" },
  {
    key: "compliance_flags",
    label: "Compliance flags",
    table: "compliance_flags",
    dateCol: "created_at",
  },
  { key: "fraud_events", label: "Fraud events", table: "fraud_events", dateCol: "created_at" },
  {
    key: "admin_audit_logs",
    label: "Admin audit logs",
    table: "admin_audit_logs",
    dateCol: "created_at",
  },
];

function toCsv(rows: any[]): string {
  if (rows.length === 0) return "";
  const cols = Object.keys(rows[0]);
  const esc = (v: any) => {
    if (v === null || v === undefined) return "";
    const s = typeof v === "object" ? JSON.stringify(v) : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [cols.join(","), ...rows.map((r) => cols.map((c) => esc(r[c])).join(","))].join("\n");
}

export function ReportsTab() {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState<string | null>(null);

  async function exportReport(r: ReportDef) {
    setBusy(r.key);
    try {
      let q = sb.from(r.table).select("*").order(r.dateCol, { ascending: false }).limit(10000);
      if (from) q = q.gte(r.dateCol, new Date(from).toISOString());
      if (to) q = q.lte(r.dateCol, new Date(to + "T23:59:59").toISOString());
      if (status) q = q.eq("status", status);
      const { data, error } = await q;
      if (error) throw error;
      const rows = data ?? [];
      const csv = toCsv(rows);
      const fileName = `${r.key}_${new Date().toISOString().slice(0, 10)}.csv`;

      // Compliance exports fail closed: establish the durable audit record
      // before allowing sensitive rows to leave the browser.
      const { error: auditError } = await sb.rpc("log_report_export", {
        p_report_type: r.key,
        p_date_from: from ? new Date(from).toISOString() : null,
        p_date_to: to ? new Date(to + "T23:59:59").toISOString() : null,
        p_filters: { status: status || null },
        p_file_name: fileName,
        p_row_count: rows.length,
      });
      if (auditError) {
        throw new Error("Export audit log unavailable. No file was downloaded.");
      }

      const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = fileName;
      a.click();
      URL.revokeObjectURL(url);
      toast.success(`${r.label}: ${rows.length} rows exported`);
    } catch (e: any) {
      toast.error(e.message ?? "Export failed");
    } finally {
      setBusy(null);
    }
  }

  return (
    <Card className="p-6">
      <h3 className="text-lg font-semibold text-secondary">Compliance exports</h3>
      <p className="mt-1 text-xs text-muted-foreground">
        All exports are admin-only and recorded in the audit log.
      </p>

      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <div>
          <Label>From</Label>
          <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
        </div>
        <div>
          <Label>To</Label>
          <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
        </div>
        <div>
          <Label>Status filter (optional)</Label>
          <Input
            placeholder="e.g. approved"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          />
        </div>
      </div>

      <div className="mt-6 grid gap-2 sm:grid-cols-2">
        {REPORTS.map((r) => (
          <div
            key={r.key}
            className="flex items-center justify-between rounded-lg border border-border p-3"
          >
            <div>
              <div className="font-medium">{r.label}</div>
              <div className="text-xs text-muted-foreground">{r.table}</div>
            </div>
            <Button size="sm" disabled={busy === r.key} onClick={() => exportReport(r)}>
              {busy === r.key ? "Exporting…" : "Download CSV"}
            </Button>
          </div>
        ))}
      </div>
    </Card>
  );
}
