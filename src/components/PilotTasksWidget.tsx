import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CheckCircle2, Circle, AlertTriangle, Clock } from "lucide-react";
import { toast } from "sonner";

const sb = supabase as any;

const ICONS: Record<string, any> = {
  not_started: Circle,
  in_progress: Clock,
  completed: CheckCircle2,
  blocked: AlertTriangle,
};
const NEXT: Record<string, string> = {
  not_started: "in_progress",
  in_progress: "completed",
  completed: "not_started",
  blocked: "not_started",
};

export function PilotTasksWidget({ type = "customer" }: { type?: "customer" | "merchant" }) {
  const { user } = useAuth();
  const [participant, setParticipant] = useState<any>(null);
  const [tasks, setTasks] = useState<any[]>([]);

  async function load() {
    if (!user) return;
    const { data: p } = await sb
      .from("pilot_participants")
      .select("*")
      .eq("user_id", user.id)
      .eq("participant_type", type)
      .maybeSingle();
    setParticipant(p);
    if (!p) {
      setTasks([]);
      return;
    }
    const { data: t } = await sb
      .from("pilot_tasks")
      .select("*")
      .eq("participant_id", p.id)
      .order("sort_order");
    setTasks(t ?? []);
  }
  useEffect(() => {
    load(); /* eslint-disable-next-line */
  }, [user?.id]);

  async function advance(t: any) {
    const next = NEXT[t.status];
    const patch: any = { status: next };
    if (next === "completed") patch.completed_at = new Date().toISOString();
    const { error } = await sb.from("pilot_tasks").update(patch).eq("id", t.id);
    if (error) return toast.error(error.message);
    load();
  }

  if (!participant) return null;
  const done = tasks.filter((t) => t.status === "completed").length;

  return (
    <Card className="p-6">
      <div className="flex items-center justify-between">
        <div>
          <div className="text-lg font-semibold text-secondary">Pilot tasks</div>
          <div className="text-xs text-muted-foreground">
            Onboarding: {participant.onboarding_status.replace(/_/g, " ")}
          </div>
        </div>
        <Badge variant="outline">
          {done}/{tasks.length}
        </Badge>
      </div>
      <ul className="mt-4 space-y-2">
        {tasks.map((t) => {
          const Icon = ICONS[t.status] ?? Circle;
          return (
            <li
              key={t.id}
              className="flex items-center justify-between gap-3 rounded-md border border-border p-2"
            >
              <div className="flex items-center gap-2 min-w-0">
                <Icon
                  className={`h-4 w-4 shrink-0 ${t.status === "completed" ? "text-primary" : "text-muted-foreground"}`}
                />
                <span
                  className={`text-sm truncate ${t.status === "completed" ? "line-through text-muted-foreground" : ""}`}
                >
                  {t.task_title}
                </span>
              </div>
              <Button size="sm" variant="outline" onClick={() => advance(t)}>
                {t.status === "completed" ? "Reset" : t.status === "in_progress" ? "Done" : "Start"}
              </Button>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
