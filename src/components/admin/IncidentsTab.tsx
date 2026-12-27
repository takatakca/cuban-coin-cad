import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";

const sb = supabase as any;

const SEV: Record<string, "default" | "secondary" | "outline" | "destructive"> = {
  low: "outline",
  medium: "secondary",
  high: "destructive",
  critical: "destructive",
};

export function IncidentsTab() {
  const [rows, setRows] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<any>(null);
  const [form, setForm] = useState({
    title: "",
    description: "",
    severity: "low",
    affected_users: "0",
    affected_merchants: "0",
  });

  async function load() {
    const { data } = await sb
      .from("incident_reports")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(200);
    setRows(data ?? []);
  }
  useEffect(() => {
    load();
  }, []);

  async function create() {
    if (!form.title) return toast.error("Title required");
    const uid = (await sb.auth.getUser()).data.user?.id;
    const { error } = await sb.from("incident_reports").insert({
      title: form.title,
      description: form.description,
      severity: form.severity,
      affected_users: Number(form.affected_users || 0),
      affected_merchants: Number(form.affected_merchants || 0),
      created_by: uid,
    });
    if (error) return toast.error(error.message);
    toast.success("Incident created");
    setOpen(false);
    setForm({
      title: "",
      description: "",
      severity: "low",
      affected_users: "0",
      affected_merchants: "0",
    });
    load();
  }

  async function update() {
    const uid = (await sb.auth.getUser()).data.user?.id;
    const patch: any = {
      status: selected.status,
      resolution_notes: selected.resolution_notes,
      severity: selected.severity,
      updated_at: new Date().toISOString(),
    };
    if (["resolved", "closed"].includes(selected.status) && !selected.resolved_at) {
      patch.resolved_at = new Date().toISOString();
      patch.resolved_by = uid;
    }
    const { error } = await sb.from("incident_reports").update(patch).eq("id", selected.id);
    if (error) return toast.error(error.message);
    toast.success("Updated");
    setSelected(null);
    load();
  }

  function exportCsv() {
    if (rows.length === 0) return toast.error("No incidents");
    const cols = [
      "id",
      "title",
      "severity",
      "status",
      "affected_users",
      "affected_merchants",
      "created_at",
      "resolved_at",
      "description",
      "resolution_notes",
    ];
    const esc = (v: any) =>
      v == null ? "" : /[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v);
    const csv = [cols.join(","), ...rows.map((r) => cols.map((c) => esc(r[c])).join(","))].join(
      "\n",
    );
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `incidents_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <Card className="p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-lg font-semibold text-secondary">Incident reports</h3>
        <div className="flex gap-2">
          <Button size="sm" variant="outline" onClick={exportCsv}>
            Export CSV
          </Button>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button size="sm">New incident</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Create incident</DialogTitle>
              </DialogHeader>
              <div className="space-y-3 text-sm">
                <div>
                  <Label>Title</Label>
                  <Input
                    value={form.title}
                    onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                  />
                </div>
                <div>
                  <Label>Severity</Label>
                  <Select
                    value={form.severity}
                    onValueChange={(v) => setForm((f) => ({ ...f, severity: v }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {["low", "medium", "high", "critical"].map((s) => (
                        <SelectItem key={s} value={s}>
                          {s}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <Label>Affected users</Label>
                    <Input
                      type="number"
                      value={form.affected_users}
                      onChange={(e) => setForm((f) => ({ ...f, affected_users: e.target.value }))}
                    />
                  </div>
                  <div>
                    <Label>Affected merchants</Label>
                    <Input
                      type="number"
                      value={form.affected_merchants}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, affected_merchants: e.target.value }))
                      }
                    />
                  </div>
                </div>
                <div>
                  <Label>Description</Label>
                  <Textarea
                    rows={4}
                    value={form.description}
                    onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  />
                </div>
                <Button onClick={create}>Create</Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {rows.length === 0 ? (
        <p className="mt-6 text-sm text-muted-foreground">No incidents recorded.</p>
      ) : (
        <table className="mt-4 w-full text-sm">
          <thead className="text-left text-xs uppercase text-muted-foreground">
            <tr>
              <th className="py-2">Title</th>
              <th>Severity</th>
              <th>Status</th>
              <th>Affected</th>
              <th>Created</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-t border-border">
                <td className="py-3 font-medium">{r.title}</td>
                <td>
                  <Badge variant={SEV[r.severity]} className="capitalize">
                    {r.severity}
                  </Badge>
                </td>
                <td>
                  <Badge variant="outline" className="capitalize">
                    {r.status}
                  </Badge>
                </td>
                <td className="text-xs">
                  {r.affected_users}u / {r.affected_merchants}m
                </td>
                <td className="text-xs">{new Date(r.created_at).toLocaleDateString()}</td>
                <td className="text-right">
                  <Button size="sm" variant="outline" onClick={() => setSelected({ ...r })}>
                    Manage
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <Dialog open={!!selected} onOpenChange={(o) => !o && setSelected(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{selected?.title}</DialogTitle>
          </DialogHeader>
          {selected && (
            <div className="space-y-3 text-sm">
              <div className="text-xs text-muted-foreground">
                Created {new Date(selected.created_at).toLocaleString()}
              </div>
              <div>
                <Label>Severity</Label>
                <Select
                  value={selected.severity}
                  onValueChange={(v) => setSelected({ ...selected, severity: v })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {["low", "medium", "high", "critical"].map((s) => (
                      <SelectItem key={s} value={s}>
                        {s}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Status</Label>
                <Select
                  value={selected.status}
                  onValueChange={(v) => setSelected({ ...selected, status: v })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {["open", "investigating", "resolved", "closed"].map((s) => (
                      <SelectItem key={s} value={s}>
                        {s}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Description</Label>
                <Textarea rows={3} value={selected.description ?? ""} readOnly />
              </div>
              <div>
                <Label>Resolution notes</Label>
                <Textarea
                  rows={3}
                  value={selected.resolution_notes ?? ""}
                  onChange={(e) => setSelected({ ...selected, resolution_notes: e.target.value })}
                />
              </div>
              <Button onClick={update}>Save</Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </Card>
  );
}
