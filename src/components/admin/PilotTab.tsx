import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { AlertTriangle, Copy, LifeBuoy } from "lucide-react";
import { PilotIssuesSection } from "./PilotIssuesSection";
import { PilotTemplatesSection } from "./PilotTemplatesSection";
import { PilotReadinessSection } from "./PilotReadinessSection";

const sb = supabase as any;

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

export function PilotTab() {
  const [invites, setInvites] = useState<any[]>([]);
  const [participants, setParticipants] = useState<any[]>([]);
  const [feedback, setFeedback] = useState<any[]>([]);
  const [tasks, setTasks] = useState<any[]>([]);
  const [settings, setSettings] = useState<any[]>([]);
  const [issues, setIssues] = useState<any[]>([]);
  const [issuePrefill, setIssuePrefill] = useState<any>(undefined);
  const [fbFilter, setFbFilter] = useState<string>("all");

  // invite form
  const [iEmail, setIEmail] = useState("");
  const [iPhone, setIPhone] = useState("");
  const [iType, setIType] = useState("customer");
  const [iNotes, setINotes] = useState("");

  async function load() {
    const [a, b, c, d, s, i] = await Promise.all([
      sb.from("pilot_invites").select("*").order("created_at", { ascending: false }).limit(500),
      sb
        .from("pilot_participants")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(500),
      sb.from("pilot_feedback").select("*").order("created_at", { ascending: false }).limit(500),
      sb.from("pilot_tasks").select("*").limit(2000),
      sb.from("platform_settings").select("*").order("key"),
      sb.from("pilot_issues").select("*").order("created_at", { ascending: false }).limit(500),
    ]);
    setInvites(a.data ?? []);
    setParticipants(b.data ?? []);
    setFeedback(c.data ?? []);
    setTasks(d.data ?? []);
    setSettings(s.data ?? []);
    setIssues(i.data ?? []);
  }
  useEffect(() => {
    load();
  }, []);

  const pilotSettings = useMemo(() => {
    const map: Record<string, any> = {};
    settings.forEach((s) => (map[s.key] = s));
    return map;
  }, [settings]);

  const customerCount = participants.filter(
    (p) => p.participant_type === "customer" && p.status !== "removed",
  ).length;
  const merchantCount = participants.filter(
    (p) => p.participant_type === "merchant" && p.status !== "removed",
  ).length;
  const maxUsers = Number(pilotSettings.max_pilot_users?.value ?? 25);
  const maxMerchants = Number(pilotSettings.max_pilot_merchants?.value ?? 10);
  const publicSignupOn = pilotSettings.public_signup_enabled?.value === true;
  const pilotModeOn = pilotSettings.pilot_mode_enabled?.value === true;

  const verifiedUsers = participants.filter((p) =>
    ["verified", "tested_deposit", "tested_purchase", "tested_dispute", "completed"].includes(
      p.onboarding_status,
    ),
  ).length;
  const purchasedUsers = participants.filter((p) =>
    ["tested_purchase", "tested_dispute", "completed"].includes(p.onboarding_status),
  ).length;
  const ratings = feedback.filter((f) => f.rating).map((f) => f.rating);
  const avgRating = ratings.length
    ? (ratings.reduce((a, b) => a + b, 0) / ratings.length).toFixed(2)
    : "—";
  const openFeedback = feedback.filter((f) => f.status === "open").length;
  const completedTasks = tasks.filter((t) => t.status === "completed").length;
  const pctTasks = tasks.length ? Math.round((100 * completedTasks) / tasks.length) : 0;

  async function createInvite() {
    if (!iEmail && !iPhone) return toast.error("Email or phone required");
    const u = (await sb.auth.getUser()).data.user?.id;
    const { error } = await sb.from("pilot_invites").insert({
      email: iEmail || null,
      phone: iPhone || null,
      invite_type: iType,
      notes: iNotes || null,
      invited_by: u,
    });
    if (error) return toast.error(error.message);
    setIEmail("");
    setIPhone("");
    setINotes("");
    toast.success("Invite created");
    load();
  }
  async function revoke(id: string) {
    const { error } = await sb.from("pilot_invites").update({ status: "revoked" }).eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Revoked");
    load();
  }
  function copy(code: string) {
    navigator.clipboard.writeText(code);
    toast.success("Copied");
  }

  async function setParticipantStatus(p: any, status: string) {
    const { error } = await sb.from("pilot_participants").update({ status }).eq("id", p.id);
    if (error) return toast.error(error.message);
    if (p.user_id)
      await sb.from("notifications").insert({
        user_id: p.user_id,
        type: "system",
        title: `Pilot status: ${status}`,
        message: `Your pilot status changed to ${status}.`,
      });
    toast.success("Updated");
    load();
  }
  async function saveNotes(p: any, notes: string) {
    const { error } = await sb.from("pilot_participants").update({ notes }).eq("id", p.id);
    if (error) return toast.error(error.message);
    toast.success("Saved");
    load();
  }

  async function setFeedbackStatus(f: any, status: string) {
    const u = (await sb.auth.getUser()).data.user?.id;
    const { error } = await sb
      .from("pilot_feedback")
      .update({ status, reviewed_by: u, reviewed_at: new Date().toISOString() })
      .eq("id", f.id);
    if (error) return toast.error(error.message);
    if (f.user_id && status === "resolved") {
      await sb.from("notifications").insert({
        user_id: f.user_id,
        type: "system",
        title: "Feedback resolved",
        message: f.title || "Your feedback has been reviewed.",
      });
    }
    toast.success("Updated");
    load();
  }

  async function toggleSetting(key: string, next: boolean) {
    const cur = pilotSettings[key];
    if (cur?.is_dangerous && next) {
      const t = prompt(`DANGER: type ENABLE-${key.toUpperCase()} to enable`);
      if (t !== `ENABLE-${key.toUpperCase()}`) return toast.error("Confirmation failed");
    }
    const u = (await sb.auth.getUser()).data.user?.id;
    const { error } = await sb
      .from("platform_settings")
      .update({ value: next, updated_by: u, updated_at: new Date().toISOString() })
      .eq("key", key);
    if (error) return toast.error(error.message);
    toast.success(`${key} = ${next}`);
    load();
  }

  const PILOT_KEYS = [
    "pilot_mode_enabled",
    "public_signup_enabled",
    "invite_only_registration",
    "pilot_deposits_enabled",
    "pilot_settlements_enabled",
    "pilot_solana_pay_enabled",
  ];

  return (
    <div className="space-y-6">
      {publicSignupOn && (
        <Card className="border-destructive bg-destructive/10 p-4 text-sm">
          <div className="flex items-start gap-2">
            <AlertTriangle className="mt-0.5 h-5 w-5 text-destructive" />
            <div>
              <div className="font-semibold text-destructive">Public signup is enabled.</div>
              <div className="text-muted-foreground">
                Pilot rules are bypassed. Disable for invite-only mode.
              </div>
            </div>
          </div>
        </Card>
      )}
      {!pilotModeOn && (
        <Card className="border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
          Pilot mode is OFF.
        </Card>
      )}

      <div className="grid gap-3 md:grid-cols-4">
        <Stat label={`Customers (${customerCount}/${maxUsers})`} value={customerCount} />
        <Stat label={`Merchants (${merchantCount}/${maxMerchants})`} value={merchantCount} />
        <Stat label="Verified users" value={verifiedUsers} />
        <Stat label="Completed purchases" value={purchasedUsers} />
        <Stat label="Avg feedback rating" value={avgRating as any} />
        <Stat label="Open feedback" value={openFeedback} />
        <Stat label="Task completion" value={`${pctTasks}%`} />
        <Stat label="Invites sent" value={invites.length} />
      </div>

      <Tabs defaultValue="invites">
        <TabsList className="flex-wrap">
          <TabsTrigger value="invites">Invites</TabsTrigger>
          <TabsTrigger value="participants">Participants</TabsTrigger>
          <TabsTrigger value="feedback">Feedback</TabsTrigger>
          <TabsTrigger value="support">Support</TabsTrigger>
          <TabsTrigger value="issues">Issues</TabsTrigger>
          <TabsTrigger value="templates">Templates</TabsTrigger>
          <TabsTrigger value="readiness">Readiness</TabsTrigger>
          <TabsTrigger value="settings">Pilot settings</TabsTrigger>
        </TabsList>

        <TabsContent value="invites" className="mt-4 space-y-4">
          <Card className="p-6">
            <h3 className="text-lg font-semibold text-secondary">Create invite</h3>
            <div className="mt-4 grid gap-3 md:grid-cols-4">
              <div>
                <Label>Email</Label>
                <Input value={iEmail} onChange={(e) => setIEmail(e.target.value)} type="email" />
              </div>
              <div>
                <Label>Phone</Label>
                <Input value={iPhone} onChange={(e) => setIPhone(e.target.value)} />
              </div>
              <div>
                <Label>Type</Label>
                <Select value={iType} onValueChange={setIType}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {["customer", "merchant", "admin_tester"].map((x) => (
                      <SelectItem key={x} value={x}>
                        {x}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Notes</Label>
                <Input value={iNotes} onChange={(e) => setINotes(e.target.value)} />
              </div>
            </div>
            <div className="mt-4 flex gap-2">
              <Button onClick={createInvite}>Create invite</Button>
              <Button variant="outline" onClick={() => downloadCsv(invites, "pilot_invites.csv")}>
                Export CSV
              </Button>
            </div>
          </Card>

          <Card className="p-6">
            <h3 className="text-lg font-semibold text-secondary">Invites</h3>
            {invites.length === 0 ? (
              <p className="mt-2 text-sm text-muted-foreground">No invites yet.</p>
            ) : (
              <table className="mt-3 w-full text-sm">
                <thead className="text-left text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="py-2">Code</th>
                    <th>Type</th>
                    <th>Contact</th>
                    <th>Status</th>
                    <th>Expires</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {invites.map((i) => (
                    <tr key={i.id} className="border-t border-border">
                      <td className="py-3 font-mono text-xs">
                        {i.invite_code}{" "}
                        <button onClick={() => copy(i.invite_code)}>
                          <Copy className="inline h-3 w-3" />
                        </button>
                      </td>
                      <td>{i.invite_type}</td>
                      <td className="text-xs">{i.email || i.phone}</td>
                      <td>
                        <Badge
                          variant={
                            i.status === "accepted"
                              ? "default"
                              : i.status === "pending"
                                ? "outline"
                                : "secondary"
                          }
                          className="capitalize"
                        >
                          {i.status}
                        </Badge>
                      </td>
                      <td className="text-xs">{new Date(i.expires_at).toLocaleDateString()}</td>
                      <td className="text-right">
                        {i.status === "pending" && (
                          <Button size="sm" variant="outline" onClick={() => revoke(i.id)}>
                            Revoke
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </Card>
        </TabsContent>

        <TabsContent value="participants" className="mt-4">
          <Card className="p-6">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-secondary">Participants</h3>
              <Button
                variant="outline"
                size="sm"
                onClick={() => downloadCsv(participants, "pilot_participants.csv")}
              >
                Export CSV
              </Button>
            </div>
            {participants.length === 0 ? (
              <p className="mt-2 text-sm text-muted-foreground">No participants yet.</p>
            ) : (
              <div className="mt-4 space-y-3">
                {participants.map((p) => (
                  <ParticipantRow
                    key={p.id}
                    p={p}
                    onStatus={setParticipantStatus}
                    onSaveNotes={saveNotes}
                  />
                ))}
              </div>
            )}
          </Card>
        </TabsContent>

        <TabsContent value="feedback" className="mt-4">
          <Card className="p-6">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-secondary">Feedback</h3>
              <Button
                variant="outline"
                size="sm"
                onClick={() => downloadCsv(feedback, "pilot_feedback.csv")}
              >
                Export CSV
              </Button>
            </div>
            {feedback.length === 0 ? (
              <p className="mt-2 text-sm text-muted-foreground">No feedback yet.</p>
            ) : (
              <div className="mt-4 space-y-3">
                {feedback.map((f) => (
                  <div key={f.id} className="rounded-lg border border-border p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className="capitalize">
                          {f.category.replace(/_/g, " ")}
                        </Badge>
                        <Badge
                          variant={
                            f.status === "resolved"
                              ? "default"
                              : f.status === "dismissed"
                                ? "secondary"
                                : "outline"
                          }
                          className="capitalize"
                        >
                          {f.status}
                        </Badge>
                        <span className="text-xs text-muted-foreground">
                          Rating: {f.rating ?? "—"}
                        </span>
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {new Date(f.created_at).toLocaleString()}
                      </div>
                    </div>
                    {f.title && <div className="mt-1 font-medium">{f.title}</div>}
                    <p className="mt-1 text-sm whitespace-pre-wrap">{f.message}</p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {["reviewing", "resolved", "dismissed"].map((s) => (
                        <Button
                          key={s}
                          size="sm"
                          variant="outline"
                          onClick={() => setFeedbackStatus(f, s)}
                        >
                          {s}
                        </Button>
                      ))}
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => {
                          setIssuePrefill({
                            title: f.title || f.message.slice(0, 80),
                            description: f.message,
                            feedbackId: f.id,
                            userId: f.user_id,
                          });
                          toast.success("Prefilled — open Issues tab");
                        }}
                      >
                        Convert to issue
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </TabsContent>

        <TabsContent value="support" className="mt-4">
          <Card className="p-6">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold text-secondary flex items-center gap-2">
                <LifeBuoy className="h-5 w-5" />
                Support queue
              </h3>
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  downloadCsv(
                    feedback.filter((f) => f.category === "support_request"),
                    "pilot_support.csv",
                  )
                }
              >
                Export CSV
              </Button>
            </div>
            {(() => {
              const support = feedback.filter((f) => f.category === "support_request");
              const visible =
                fbFilter === "all" ? support : support.filter((f) => f.status === fbFilter);
              return (
                <>
                  <div className="mt-3 flex flex-wrap gap-2 text-xs">
                    {["all", "open", "reviewing", "resolved", "dismissed"].map((s) => (
                      <Button
                        key={s}
                        size="sm"
                        variant={fbFilter === s ? "default" : "outline"}
                        onClick={() => setFbFilter(s)}
                      >
                        {s}
                      </Button>
                    ))}
                  </div>
                  {visible.length === 0 ? (
                    <p className="mt-3 text-sm text-muted-foreground">No support requests.</p>
                  ) : (
                    <div className="mt-4 space-y-3">
                      {visible.map((f) => (
                        <div key={f.id} className="rounded-lg border border-border p-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <Badge
                              variant={f.status === "resolved" ? "default" : "outline"}
                              className="capitalize"
                            >
                              {f.status}
                            </Badge>
                            <div className="text-xs text-muted-foreground">
                              {new Date(f.created_at).toLocaleString()}
                            </div>
                          </div>
                          {f.title && <div className="mt-1 font-medium">{f.title}</div>}
                          <p className="mt-1 text-sm whitespace-pre-wrap">{f.message}</p>
                          <div className="mt-2 flex flex-wrap gap-2">
                            <Button size="sm" onClick={() => setFeedbackStatus(f, "resolved")}>
                              Mark resolved
                            </Button>
                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={() => {
                                setIssuePrefill({
                                  title: f.title || f.message.slice(0, 80),
                                  description: f.message,
                                  feedbackId: f.id,
                                  userId: f.user_id,
                                });
                                toast.success("Prefilled — open Issues tab");
                              }}
                            >
                              Convert to issue
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              );
            })()}
          </Card>
        </TabsContent>

        <TabsContent value="issues" className="mt-4">
          <PilotIssuesSection prefill={issuePrefill} />
        </TabsContent>

        <TabsContent value="templates" className="mt-4">
          <PilotTemplatesSection invites={invites} />
        </TabsContent>

        <TabsContent value="readiness" className="mt-4 space-y-4">
          <PilotReadinessSection
            checks={[
              {
                label: "≥ 5 customer invites created",
                ok: invites.filter((i) => i.invite_type === "customer").length >= 5,
                detail: `${invites.filter((i) => i.invite_type === "customer").length}`,
              },
              {
                label: "≥ 2 merchant invites created",
                ok: invites.filter((i) => i.invite_type === "merchant").length >= 2,
                detail: `${invites.filter((i) => i.invite_type === "merchant").length}`,
              },
              {
                label: "Test deposit completed",
                ok: participants.some((p) =>
                  ["tested_deposit", "tested_purchase", "tested_dispute", "completed"].includes(
                    p.onboarding_status,
                  ),
                ),
              },
              {
                label: "Test purchase completed",
                ok: participants.some((p) =>
                  ["tested_purchase", "tested_dispute", "completed"].includes(p.onboarding_status),
                ),
              },
              {
                label: "Test refund completed",
                ok: tasks.some((t) => t.task_key?.includes("refund") && t.status === "completed"),
              },
              {
                label: "Test dispute completed",
                ok:
                  participants.some((p) =>
                    ["tested_dispute", "completed"].includes(p.onboarding_status),
                  ) ||
                  tasks.some((t) => t.task_key?.includes("dispute") && t.status === "completed"),
              },
              {
                label: "Test settlement request completed",
                ok: tasks.some(
                  (t) => t.task_key?.includes("settlement") && t.status === "completed",
                ),
              },
              {
                label: "No critical open issues",
                ok: !issues.some(
                  (i) =>
                    i.severity === "critical" &&
                    !["closed", "wont_fix", "fixed"].includes(i.status),
                ),
                detail: `${issues.filter((i) => i.severity === "critical" && !["closed", "wont_fix", "fixed"].includes(i.status)).length} open`,
              },
            ]}
          />
          <Card className="p-6">
            <h3 className="text-lg font-semibold text-secondary">Pilot completion summary</h3>
            <p className="mt-1 text-xs text-muted-foreground">
              Exports a single CSV with counts across participants, tasks, feedback, and issues.
              Attach to the completion report template.
            </p>
            <Button
              className="mt-3"
              onClick={() => {
                const summary = [
                  {
                    exported_at: new Date().toISOString(),
                    invites_total: invites.length,
                    invites_accepted: invites.filter((i) => i.status === "accepted").length,
                    customers_active: customerCount,
                    merchants_active: merchantCount,
                    verified_users: verifiedUsers,
                    purchased_users: purchasedUsers,
                    tasks_total: tasks.length,
                    tasks_completed: completedTasks,
                    task_completion_pct: pctTasks,
                    feedback_total: feedback.length,
                    feedback_avg_rating: avgRating,
                    support_requests_total: feedback.filter((f) => f.category === "support_request")
                      .length,
                    support_requests_open: feedback.filter(
                      (f) =>
                        f.category === "support_request" &&
                        f.status !== "resolved" &&
                        f.status !== "dismissed",
                    ).length,
                    issues_total: issues.length,
                    issues_open: issues.filter((i) => i.status === "open").length,
                    issues_critical_open: issues.filter(
                      (i) =>
                        i.severity === "critical" &&
                        !["closed", "wont_fix", "fixed"].includes(i.status),
                    ).length,
                    test_deposit: participants.some((p) =>
                      ["tested_deposit", "tested_purchase", "tested_dispute", "completed"].includes(
                        p.onboarding_status,
                      ),
                    ),
                    test_purchase: participants.some((p) =>
                      ["tested_purchase", "tested_dispute", "completed"].includes(
                        p.onboarding_status,
                      ),
                    ),
                    test_dispute: participants.some((p) =>
                      ["tested_dispute", "completed"].includes(p.onboarding_status),
                    ),
                  },
                ];
                downloadCsv(summary, `pilot_summary_${new Date().toISOString().slice(0, 10)}.csv`);
              }}
            >
              Export Pilot Summary CSV
            </Button>
          </Card>
        </TabsContent>

        <TabsContent value="settings" className="mt-4">
          <Card className="p-6">
            <h3 className="text-lg font-semibold text-secondary">Pilot settings</h3>
            <p className="mt-1 text-xs text-muted-foreground">
              Toggles affect production behavior immediately.
            </p>
            <div className="mt-4 space-y-2">
              {PILOT_KEYS.map((k) => {
                const s = pilotSettings[k];
                if (!s) return null;
                const on = s.value === true;
                return (
                  <div
                    key={k}
                    className={`flex items-center justify-between rounded-lg border p-3 ${s.is_dangerous ? "border-destructive/50 bg-destructive/5" : "border-border"}`}
                  >
                    <div>
                      <div className="font-medium">{k}</div>
                      <div className="text-xs text-muted-foreground">{s.description}</div>
                    </div>
                    <Switch checked={on} onCheckedChange={(v) => toggleSetting(k, v)} />
                  </div>
                );
              })}
              <div className="mt-3 grid gap-3 md:grid-cols-2">
                <NumberSetting
                  s={pilotSettings.max_pilot_users}
                  keyName="max_pilot_users"
                  reload={load}
                />
                <NumberSetting
                  s={pilotSettings.max_pilot_merchants}
                  keyName="max_pilot_merchants"
                  reload={load}
                />
              </div>
            </div>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: any }) {
  return (
    <Card className="p-4">
      <div className="text-xs uppercase text-muted-foreground">{label}</div>
      <div className="mt-1 text-2xl font-bold text-secondary">{value}</div>
    </Card>
  );
}

function ParticipantRow({ p, onStatus, onSaveNotes }: any) {
  const [notes, setNotes] = useState(p.notes ?? "");
  return (
    <div className="rounded-lg border border-border p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="capitalize">
            {p.participant_type}
          </Badge>
          <Badge
            variant={
              p.status === "active"
                ? "default"
                : p.status === "removed"
                  ? "destructive"
                  : "secondary"
            }
            className="capitalize"
          >
            {p.status}
          </Badge>
          <span className="text-xs text-muted-foreground">
            {p.onboarding_status.replace(/_/g, " ")}
          </span>
        </div>
        <span className="text-xs font-mono text-muted-foreground">
          {p.user_id?.slice(0, 8) ?? "—"}
        </span>
      </div>
      <Textarea
        className="mt-2"
        rows={2}
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        placeholder="Admin notes"
      />
      <div className="mt-2 flex flex-wrap gap-2">
        <Button size="sm" onClick={() => onSaveNotes(p, notes)}>
          Save notes
        </Button>
        {p.status !== "paused" && (
          <Button size="sm" variant="outline" onClick={() => onStatus(p, "paused")}>
            Pause
          </Button>
        )}
        {p.status !== "active" && (
          <Button size="sm" variant="outline" onClick={() => onStatus(p, "active")}>
            Activate
          </Button>
        )}
        {p.status !== "removed" && (
          <Button size="sm" variant="destructive" onClick={() => onStatus(p, "removed")}>
            Remove
          </Button>
        )}
      </div>
    </div>
  );
}

function NumberSetting({ s, keyName, reload }: any) {
  const [v, setV] = useState(String(s?.value ?? ""));
  if (!s) return null;
  async function save() {
    const n = Number(v);
    if (!Number.isFinite(n) || n < 0) return toast.error("Invalid");
    const u = (await sb.auth.getUser()).data.user?.id;
    const { error } = await sb
      .from("platform_settings")
      .update({ value: n, updated_by: u, updated_at: new Date().toISOString() })
      .eq("key", keyName);
    if (error) return toast.error(error.message);
    toast.success("Saved");
    reload();
  }
  return (
    <div className="rounded-lg border border-border p-3">
      <Label className="text-xs">{keyName}</Label>
      <div className="mt-1 flex gap-2">
        <Input type="number" value={v} onChange={(e) => setV(e.target.value)} />
        <Button size="sm" onClick={save}>
          Save
        </Button>
      </div>
    </div>
  );
}
