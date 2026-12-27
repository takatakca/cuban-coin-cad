import { useEffect, useState } from "react";
import { Check, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * A staged progress display used for flows that need to explain what is
 * happening while it happens (wallet linking, payment preparation).
 * Purely presentational: the caller owns the real work.
 */
export function StepSequence({
  steps,
  interval = 700,
  running = true,
  onComplete,
  className,
}: {
  steps: string[];
  interval?: number;
  running?: boolean;
  onComplete?: () => void;
  className?: string;
}) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (!running) return;
    if (index >= steps.length) {
      onComplete?.();
      return;
    }
    const t = setTimeout(() => setIndex((i) => i + 1), interval);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, running, steps.length, interval]);

  return (
    <ol className={cn("space-y-2.5", className)} aria-live="polite">
      {steps.map((s, i) => {
        const done = i < index;
        const active = i === index;
        return (
          <li
            key={s}
            className={cn(
              "flex items-center gap-2.5 text-sm transition-opacity duration-300",
              done || active ? "opacity-100" : "opacity-35",
            )}
          >
            <span
              className={cn(
                "grid h-6 w-6 shrink-0 place-items-center rounded-full transition-colors",
                done
                  ? "bg-success-soft text-success"
                  : active
                    ? "bg-surface-2 text-foreground"
                    : "bg-surface text-muted-foreground",
              )}
            >
              {done ? (
                <Check className="cc-ring-in h-3.5 w-3.5" />
              ) : active ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <span className="h-1.5 w-1.5 rounded-full bg-current" />
              )}
            </span>
            <span
              className={cn("min-w-0 truncate", done ? "text-muted-foreground" : "text-foreground")}
            >
              {s}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
