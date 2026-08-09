import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { SiteLayout } from "@/components/SiteLayout";
import { RequireAuth } from "@/components/RequireAuth";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/lib/auth";
import { fetchActivity, humanStatus, statusTone, type ActivityCategory, type ActivityItem } from "@/lib/activity";
import { formatDateTime, formatToken } from "@/lib/money";
import { ArrowDownLeft, ArrowUpRight, Repeat, Search, Undo2 } from "lucide-react";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/activity")({
  head: () => ({
    meta: [
      { title: "Activity — Canada Coin Token" },
      { name: "description", content: "One timeline of your deposits, conversions, merchant payments and refunds with searchable receipts." },
      { property: "og:title", content: "Activity — Canada Coin Token" },
      { property: "og:description", content: "Every deposit, conversion, payment and refund in one searchable timeline." },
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
  { id: "money_added", label: "Money added" },
  { id: "payment", label: "Payments" },
  { id: "conversion", label: "Conversions" },
  { id: "refund", label: "Refunds" },
];

export function ActivityRow({ item }: { item: ActivityItem }) {
  const tone = statusTone(item.status);
  const Icon =
    item.kind === "conversion" ? Repeat : item.kind === "refund" ? Undo2 : item.direction === "in" ? ArrowDownLeft : ArrowUpRight;

  return (
    <Link
      to="/activity/$transactionId"
      params={{ transactionId: item.id }}
      className="flex items-center gap-3 rounded-xl px-2 py-3 transition-colors hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      <span
        className={cn(
          "grid h-10 w-10 shrink-0 place-items-center rounded-full",
          item.direction === "in" ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40" : "bg-surface-2 text-foreground",
        )}
      >
        <Icon className="h-4 w-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium text-foreground">{item.title}</span>
        <span className="block truncate text-xs text-muted-foreground">
          {item.subtitle} · {formatDateTime(item.createdAt)}
        </span>
      </span>
      <span className="shrink-0 text-right">
        <span
          className={cn(
            "block text-sm font-semibold tabular-nums",
            item.direction === "in" ? "text-emerald-700 dark:text-emerald-400" : "text-foreground",
          )}
        >
          {item.direction === "in" ? "+" : item.direction === "out" ? "−" : ""}
          {formatToken(item.amount, item.token)}
        </span>
        {item.secondary && <span className="block text-[11px] text-muted-foreground">{item.secondary}</span>}
        <span
          className={cn(
            "mt-0.5 inline-block text-[10px] font-semibold uppercase tracking-wide",
            tone === "ok" ? "text-emerald-700 dark:text-emerald-400" : tone === "bad" ? "text-destructive" : "text-amber-600",
          )}
        >
          {humanStatus(item.status)}
        </span>
      </span>
    </Link>
  );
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

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return items.filter((i) => {
      if (filter !== "all" && i.category !== filter) return false;
      if (!needle) return true;
      return [i.title, i.subtitle, i.reference, i.merchant ?? ""].join(" ").toLowerCase().includes(needle);
    });
  }, [items, filter, q]);

  return (
    <SiteLayout>
      <div className="container mx-auto max-w-3xl px-4 py-8 sm:py-12">
        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">Activity</h1>
        <p className="mt-1 text-sm text-muted-foreground">Deposits, conversions, payments and refunds in one place.</p>

        <div className="mt-6 space-y-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search reference, merchant or order"
              aria-label="Search activity"
              className="pl-9"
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
                  "rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors",
                  filter === f.id ? "border-primary bg-primary text-primary-foreground" : "hover:bg-surface-2",
                )}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <Card className="mt-5 p-2 sm:p-4">
          {loading ? (
            <div className="space-y-3 p-2">
              {[0, 1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-14 w-full" />
              ))}
            </div>
          ) : filtered.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm text-muted-foreground">No activity to show yet.</p>
              <Badge variant="outline" className="mt-3">
                <Link to="/transfer">Add money to get started</Link>
              </Badge>
            </div>
          ) : (
            <div className="divide-y">
              {filtered.map((i) => (
                <ActivityRow key={i.id} item={i} />
              ))}
            </div>
          )}
        </Card>
      </div>
    </SiteLayout>
  );
}
