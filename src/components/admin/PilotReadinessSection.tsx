import { Card } from "@/components/ui/card";
import { CheckCircle2, XCircle } from "lucide-react";

type Check = { label: string; ok: boolean; detail?: string };

export function PilotReadinessSection({ checks }: { checks: Check[] }) {
  const passed = checks.filter((c) => c.ok).length;
  return (
    <Card className="p-6">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-secondary">Pilot readiness</h3>
        <span className="text-sm text-muted-foreground">
          {passed}/{checks.length} passed
        </span>
      </div>
      <ul className="mt-4 space-y-2">
        {checks.map((c, idx) => (
          <li
            key={idx}
            className="flex items-start justify-between rounded-md border border-border p-2"
          >
            <div className="flex items-start gap-2">
              {c.ok ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 text-primary" />
              ) : (
                <XCircle className="mt-0.5 h-4 w-4 text-destructive" />
              )}
              <span className="text-sm">{c.label}</span>
            </div>
            {c.detail && <span className="text-xs text-muted-foreground">{c.detail}</span>}
          </li>
        ))}
      </ul>
    </Card>
  );
}
