import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Bell, Check } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";

type Notif = {
  id: string;
  title: string;
  message: string | null;
  type: "info" | "success" | "warning" | "danger";
  read_at: string | null;
  created_at: string;
};

const COLORS: Record<Notif["type"], string> = {
  info: "border-l-primary",
  success: "border-l-emerald-500",
  warning: "border-l-amber-500",
  danger: "border-l-destructive",
};

export function NotificationsPanel() {
  const { user } = useAuth();
  const [items, setItems] = useState<Notif[]>([]);

  async function load() {
    if (!user) return;
    const { data } = await supabase
      .from("notifications")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(20);
    setItems((data ?? []) as Notif[]);
  }

  useEffect(() => {
    load();
    if (!user) return;
    const ch = supabase
      .channel("notifications")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "notifications", filter: `user_id=eq.${user.id}` },
        () => load(),
      )
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const unread = items.filter((i) => !i.read_at).length;

  async function markAll() {
    await supabase.rpc("mark_all_notifications_read");
    load();
  }

  return (
    <Card className="p-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 font-semibold text-secondary">
          <Bell className="h-4 w-4" />
          Notifications
          {unread > 0 && <span className="rounded-full bg-primary px-2 py-0.5 text-xs text-primary-foreground">{unread}</span>}
        </div>
        {unread > 0 && (
          <Button variant="ghost" size="sm" onClick={markAll}>
            <Check className="mr-1 h-4 w-4" /> Mark all read
          </Button>
        )}
      </div>
      <div className="mt-3 space-y-2">
        {items.length === 0 && <p className="text-sm text-muted-foreground">No notifications yet.</p>}
        {items.map((n) => (
          <div
            key={n.id}
            className={`rounded-md border-l-4 ${COLORS[n.type]} bg-muted/40 p-3 ${n.read_at ? "opacity-70" : ""}`}
          >
            <div className="text-sm font-medium text-secondary">{n.title}</div>
            {n.message && <div className="text-xs text-muted-foreground">{n.message}</div>}
            <div className="mt-1 text-[10px] uppercase tracking-wide text-muted-foreground">
              {new Date(n.created_at).toLocaleString()}
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}
