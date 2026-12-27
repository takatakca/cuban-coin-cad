import { Link } from "@tanstack/react-router";
import { ArrowDownLeft, ArrowUpRight, Repeat, Undo2 } from "lucide-react";
import { humanStatus, statusTone, type ActivityItem } from "@/lib/activity";
import { formatDateTime, formatToken } from "@/lib/money";
import { cn } from "@/lib/utils";

export function ActivityRow({ item }: { item: ActivityItem }) {
  const tone = statusTone(item.status);
  const Icon =
    item.kind === "conversion"
      ? Repeat
      : item.kind === "refund"
        ? Undo2
        : item.direction === "in"
          ? ArrowDownLeft
          : ArrowUpRight;

  return (
    <Link
      to="/activity/$transactionId"
      params={{ transactionId: item.id }}
      className="flex items-center gap-3 rounded-xl px-2 py-3 transition-colors hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
    >
      <span
        className={cn(
          "grid h-10 w-10 shrink-0 place-items-center rounded-full",
          item.direction === "in"
            ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40"
            : "bg-surface-2 text-foreground",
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
        {item.secondary && (
          <span className="block text-[11px] text-muted-foreground">{item.secondary}</span>
        )}
        <span
          className={cn(
            "mt-0.5 inline-block text-[10px] font-semibold uppercase tracking-wide",
            tone === "ok"
              ? "text-emerald-700 dark:text-emerald-400"
              : tone === "bad"
                ? "text-destructive"
                : "text-amber-600",
          )}
        >
          {humanStatus(item.status)}
        </span>
      </span>
    </Link>
  );
}
