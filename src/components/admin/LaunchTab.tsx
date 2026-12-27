import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { AlertTriangle } from "lucide-react";

const sb = supabase as any;

const STATUS_COLORS: Record<string, "default" | "secondary" | "outline" | "destructive"> = {
  pending: "outline",
  in_progress: "secondary",
  completed: "default",
  blocked: "destructive",
};

export function LaunchTab() {
  const [items, setItems] = useState<any[]>([]);
  const [settings, setSettings] = useState<any[]>([]);
  const [drafts, setDrafts] = useState<Record<string, { status: string; notes: string }>>({});

  async function load() {
    const [c, s] = await Promise.all([
      sb.from("launch_checklist").select("*").order("sort_order"),
      sb.from("platform_settings").select("*").order("key"),
    ]);
    setItems(c.data ?? []);
    setSettings(s.data ?? []);
    const d: Record<string, { status: string; notes: string }> = {};
    (c.data ?? []).forEach((i: any) => (d[i.id] = { status: i.status, notes: i.notes ?? "" }));
    setDrafts(d);
  }
  useEffect(() => {
    load();
  }, []);

  async function saveItem(item: any) {
    const draft = drafts[item.id];
    const { error } = await sb
      .from("launch_checklist")
      .update({
        status: draft.status,
        notes: draft.notes,
        updated_by: (await sb.auth.getUser()).data.user?.id,
        updated_at: new Date().toISOString(),
      })
      .eq("id", item.id);
    if (error) return toast.error(error.message);
    toast.success("Saved");
    load();
  }

  async function toggleSetting(s: any, next: boolean) {
    if (s.is_dangerous && next) {
      if (
        !confirm(
          `DANGER: Enable "${s.key}"?\n\nThis must NOT be enabled without explicit legal approval.\n\nType OK to confirm.`,
        )
      )
        return;
      const t = prompt(`Type ENABLE-${s.key.toUpperCase()} to confirm.`);
      if (t !== `ENABLE-${s.key.toUpperCase()}`) return toast.error("Confirmation failed");
    }
    const { error } = await sb
      .from("platform_settings")
      .update({
        value: next,
        updated_by: (await sb.auth.getUser()).data.user?.id,
        updated_at: new Date().toISOString(),
      })
      .eq("key", s.key);
    if (error) return toast.error(error.message);
    toast.success(`${s.key} = ${next}`);
    load();
  }

  const completed = items.filter((i) => i.status === "completed").length;
  const dangerOn = settings.filter((s) => s.is_dangerous && s.value === true);

  return (
    <div className="space-y-6">
      <Card className="border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
        <div className="flex items-start gap-2">
          <AlertTriangle className="mt-0.5 h-5 w-5" />
          <div>
            <div className="font-semibold">Legal review required before launch.</div>
            <p className="mt-1">
              This checklist is operational only. Sign-off from counsel, FINTRAC-aware compliance
              staff, and your PSP is required before enabling mainnet or public trading.
            </p>
          </div>
        </div>
      </Card>

      {dangerOn.length > 0 && (
        <Card className="border-destructive bg-destructive/10 p-4 text-sm">
          <div className="font-semibold text-destructive">
            ⚠ Dangerous setting(s) currently enabled: {dangerOn.map((s) => s.key).join(", ")}
          </div>
        </Card>
      )}

      <Card className="p-6">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-secondary">Launch checklist</h3>
          <Badge variant="outline">
            {completed} / {items.length} completed
          </Badge>
        </div>
        <div className="mt-4 space-y-3">
          {items.map((i) => (
            <div key={i.id} className="rounded-lg border border-border p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-medium">{i.label}</div>
                  <div className="text-xs uppercase text-muted-foreground">{i.category}</div>
                </div>
                <Badge variant={STATUS_COLORS[i.status]} className="capitalize">
                  {i.status.replace(/_/g, " ")}
                </Badge>
              </div>
              <div className="mt-3 grid gap-2 sm:grid-cols-[200px_1fr_auto]">
                <Select
                  value={drafts[i.id]?.status}
                  onValueChange={(v) =>
                    setDrafts((d) => ({ ...d, [i.id]: { ...d[i.id], status: v } }))
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {["pending", "in_progress", "completed", "blocked"].map((s) => (
                      <SelectItem key={s} value={s}>
                        {s}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Textarea
                  rows={1}
                  placeholder="Notes"
                  value={drafts[i.id]?.notes ?? ""}
                  onChange={(e) =>
                    setDrafts((d) => ({ ...d, [i.id]: { ...d[i.id], notes: e.target.value } }))
                  }
                />
                <Button size="sm" onClick={() => saveItem(i)}>
                  Save
                </Button>
              </div>
              {i.updated_at && (
                <div className="mt-2 text-xs text-muted-foreground">
                  Updated {new Date(i.updated_at).toLocaleString()}
                </div>
              )}
            </div>
          ))}
        </div>
      </Card>

      <Card className="p-6">
        <h3 className="text-lg font-semibold text-secondary">Platform settings</h3>
        <p className="mt-1 text-xs text-muted-foreground">
          Toggles affect production behavior immediately.
        </p>
        <div className="mt-4 space-y-2">
          {settings.map((s) => {
            const on = s.value === true;
            return (
              <div
                key={s.key}
                className={`flex items-center justify-between rounded-lg border p-3 ${s.is_dangerous ? "border-destructive/50 bg-destructive/5" : "border-border"}`}
              >
                <div>
                  <div className="font-medium flex items-center gap-2">
                    {s.key}
                    {s.is_dangerous && (
                      <Badge variant="destructive" className="text-[10px]">
                        DANGER
                      </Badge>
                    )}
                  </div>
                  <div className="text-xs text-muted-foreground">{s.description}</div>
                </div>
                <Switch checked={on} onCheckedChange={(v) => toggleSetting(s, v)} />
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}
