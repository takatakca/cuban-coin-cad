import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { AppShell } from "@/components/app/AppShell";
import { RequireAuth } from "@/components/RequireAuth";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { fetchActivity, type ActivityCategory, type ActivityItem } from "@/lib/activity";
import { ActivityRow } from "@/components/ActivityRow";
import { Search } from "lucide-react";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/activity")({
  head: () => ({
    meta: [
      { title: "Activity — Canada Coin Token" },
      { name: "description", content: "One timeline of your deposits, conversions, merchant payments and refunds with searchable receipts." },
      { property: "og:title", content: "Activity — Canada Coin Token" },
      { property: "og:description", content: "Every deposit, conversion, payment and refund in one searchable timeline." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: () => (
    <RequireAuth>
      <Activity />
    </RequireAuth>
  ),
});

const FILTERS: { id: ActivityCategory | "all"; label: string }[] = [
  { id: "all", label: "All" },
  { id: "money_added", label: "Money in" },
  { id: "payment", label: "Payments" },
  { id: "conversion", label: "Conversions" },
  { id: "refund", label: "Refunds" },
];

function dayLabel(iso: string) {
  const d = new Date(iso);
  const today = new Date();
  const yest = new Date(today);
  yest.setDate(today.getDate() - 1);
  const same = (a: Date, b: Date) => a.toDateString() === b.toDateString();
  if (same(d, today)) return "Today";
  if (same(d, yest)) return "Yesterday";
  return d.toLocaleDateString("en-CA", { month: "short", day: "numeric", year: d.getFullYear() === today.getFullYear() ? undefined : "numeric" }).toUpperCase();
}

function Activity() {
  const { user } = useAuth();
  const [items, setItems] = useState<ActivityItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<ActivityCategory | "all">("all");
  const [q, setQ] = useState("");

  useEffect(() => {
    if (!user) return;
    fetchActivity(user.id)
      .then(setItems)
      .finally(() => setLoading(false));
  }, [user]);

  const groups = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const filtered = items.filter((i) => {
      if (filter !== "all" && i.category !== filter) return false;
      if (!needle) return true;
      return [i.title, i.subtitle, i.reference, i.merchant ?? ""].join(" ").toLowerCase().includes(needle);
    });
    const map = new Map<string, ActivityItem[]>();
    for (const item of filtered) {
      const key = dayLabel(item.createdAt);
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(item);
    }
    return [...map.entries()];
  }, [items, filter, q]);

  return (
    <AppShell title="Activity">
      <div className="mx-auto max-w-3xl">
        <div className="space-y-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search reference, merchant or order"
              aria-label="Search activity"
              className="cc-hairline h-11 w-full rounded-full border bg-background pl-10 pr-4 text-sm outline-none focus:border-ring"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            {FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setFilter(f.id)}
                aria-pressed={filter === f.id}
                className={cn(
                  "cc-hairline rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors",
                  filter === f.id
                    ? "border-foreground bg-foreground text-background"
                    : "bg-background text-muted-foreground hover:text-foreground",
                )}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-6 space-y-6">
          {loading ? (
            <div className="space-y-3">
              {[0, 1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-16 w-full rounded-2xl" />
              ))}
            </div>
          ) : groups.length === 0 ? (
            <div className="cc-hairline rounded-2xl border bg-background p-12 text-center">
              <p className="text-sm text-muted-foreground">No activity to show yet.</p>
              <Button className="mt-4" asChild>
                <Link to="/transfer" search={{ intent: "add_money" } as never}>
                  Add money to get started
                </Link>
              </Button>
            </div>
          ) : (
            groups.map(([label, rows]) => (
              <section key={label}>
                <div className="cc-label px-1 pb-2">{label}</div>
                <div className="cc-hairline divide-y rounded-2xl border bg-background px-2 sm:px-3">
                  {rows.map((i) => (
                    <ActivityRow key={i.id} item={i} />
                  ))}
                </div>
              </section>
            ))
          )}
        </div>
      </div>
    </AppShell>
  );
}
