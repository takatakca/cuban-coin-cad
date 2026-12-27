import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";

const sb = supabase as any;

const CATS = ["bug", "confusion", "compliance", "payment", "merchant", "solana", "ux", "other"];
const SEVERITIES = ["low", "medium", "high", "critical"];
const STATUSES = ["open", "investigating", "fixed", "wont_fix", "closed"];

function downloadCsv(rows: any[], name: string) {
  if (rows.length === 0) return toast.error("Nothing to export");
  const keys = Object.keys(rows[0]);
  const csv = [
    keys.join(","),
    ...rows.map((r) => keys.map((k) => JSON.stringify(r[k] ?? "")).join(",")),
  ].join("\n");
  const blob = new Blob([csv], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

export function PilotIssuesSection({
  prefill,
}: {
  prefill?: { title?: string; description?: string; feedbackId?: string; userId?: string };
}) {
  const [issues, setIssues] = useState<any[]>([]);
  const [title, setTitle] = useState(prefill?.title ?? "");
  const [description, setDescription] = useState(prefill?.description ?? "");
  const [category, setCategory] = useState("bug");
  const [severity, setSeverity] = useState("medium");
  const [filter, setFilter] = useState<string>("all");

  useEffect(() => {
    if (prefill?.title) setTitle(prefill.title);
    if (prefill?.description) setDescription(prefill.description);
  }, [prefill?.title, prefill?.description]);

  async function load() {
    const { data } = await sb
      .from("pilot_issues")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(500);
    setIssues(data ?? []);
  }
  useEffect(() => {
    load();
  }, []);

  async function create() {
    if (!title.trim()) return toast.error("Title required");
    const u = (await sb.auth.getUser()).data.user?.id;
    const { error } = await sb.from("pilot_issues").insert({
      reported_by: u,
      title: title.trim(),
      description: description.trim() || null,
      category,
      severity,
      status: "open",
      related_feedback_id: prefill?.feedbackId ?? null,
      related_user_id: prefill?.userId ?? null,
    });
    if (error) return toast.error(error.message);
    toast.success("Issue created");
    setTitle("");
    setDescription("");
    setCategory("bug");
    setSeverity("medium");
    load();
  }

  async function update(id: string, patch: any) {
    if (patch.status === "closed") patch.closed_at = new Date().toISOString();
    const { error } = await sb.from("pilot_issues").update(patch).eq("id", id);
    if (error) return toast.error(error.message);
    load();
  }

  const visible = filter === "all" ? issues : issues.filter((i) => i.status === filter);

  return (
    <div className="space-y-4">
      <Card className="p-6">
        <h3 className="text-lg font-semibold text-secondary">Create issue</h3>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          <div>
            <Label>Title</Label>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Category</Label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CATS.map((c) => (
                    <SelectItem key={c} value={c}>
                      {c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Severity</Label>
              <Select value={severity} onValueChange={setSeverity}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {SEVERITIES.map((c) => (
                    <SelectItem key={c} value={c}>
                      {c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
        <div className="mt-3">
          <Label>Description</Label>
          <Textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button onClick={create}>Create issue</Button>
          <Button variant="outline" onClick={() => downloadCsv(issues, "pilot_issues.csv")}>
            Export CSV
          </Button>
        </div>
      </Card>

      <Card className="p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-lg font-semibold text-secondary">Issues</h3>
          <div className="w-40">
            <Select value={filter} onValueChange={setFilter}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All</SelectItem>
                {STATUSES.map((s) => (
                  <SelectItem key={s} value={s}>
                    {s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        {visible.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">No issues.</p>
        ) : (
          <div className="mt-4 space-y-3">
            {visible.map((i) => (
              <IssueRow key={i.id} i={i} onUpdate={update} />
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}

function IssueRow({ i, onUpdate }: any) {
  const [notes, setNotes] = useState(i.admin_notes ?? "");
  const sevColor =
    i.severity === "critical" ? "destructive" : i.severity === "high" ? "default" : "outline";
  return (
    <div className="rounded-lg border border-border p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="capitalize">
            {i.category}
          </Badge>
          <Badge variant={sevColor as any} className="capitalize">
            {i.severity}
          </Badge>
          <Badge variant="secondary" className="capitalize">
            {i.status.replace(/_/g, " ")}
          </Badge>
        </div>
        <div className="text-xs text-muted-foreground">
          {new Date(i.created_at).toLocaleString()}
        </div>
      </div>
      <div className="mt-2 font-medium">{i.title}</div>
      {i.description && (
        <p className="mt-1 text-sm whitespace-pre-wrap text-muted-foreground">{i.description}</p>
      )}
      <Textarea
        className="mt-2"
        rows={2}
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        placeholder="Admin notes"
      />
      <div className="mt-2 flex flex-wrap gap-2">
        <Button size="sm" variant="outline" onClick={() => onUpdate(i.id, { admin_notes: notes })}>
          Save notes
        </Button>
        {SEVERITIES.filter((s) => s !== i.severity).map((s) => (
          <Button
            key={s}
            size="sm"
            variant="outline"
            onClick={() => onUpdate(i.id, { severity: s })}
          >
            Sev: {s}
          </Button>
        ))}
        {STATUSES.filter((s) => s !== i.status).map((s) => (
          <Button key={s} size="sm" variant="outline" onClick={() => onUpdate(i.id, { status: s })}>
            {s.replace(/_/g, " ")}
          </Button>
        ))}
      </div>
    </div>
  );
}
