import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { ShieldCheck, ShieldAlert, Lock } from "lucide-react";
import { formatToken } from "@/lib/money";

export interface RiskOutcome {
  risk_score: number;
  risk_level: string;
  decision: "allow" | "step_up" | "manual_review" | "block";
  rules: { rule: string; detail: string; weight: number }[];
  assessment_id?: string;
}

export interface ReviewDetails {
  youSend: { amount: number; token: string };
  theyReceive?: { amount: number; token: string };
  counterparty?: string;
  counterpartyVerified?: boolean;
  rate?: string;
  fee?: string;
  reference: string;
  method?: string;
  expiresAt?: string;
}

export function TransactionReview({
  title,
  details,
  risk,
  busy,
  confirmLabel = "Confirm payment",
  onBack,
  onConfirm,
  stepUpSlot,
}: {
  title: string;
  details: ReviewDetails;
  risk?: RiskOutcome | null;
  busy?: boolean;
  confirmLabel?: string;
  onBack: () => void;
  onConfirm: () => void;
  stepUpSlot?: React.ReactNode;
}) {
  // No verified OTP/MFA step-up exists yet; do not allow a checkbox to replace one.
  const quoteExpired =
    !details.expiresAt ||
    !Number.isFinite(Date.parse(details.expiresAt)) ||
    Date.parse(details.expiresAt) <= Date.now();
  const blocked =
    risk?.decision !== "allow" || !details.rate?.trim() || !details.fee?.trim() || quoteExpired;

  return (
    <Card className="overflow-hidden p-0">
      <div className="border-b bg-surface px-5 py-4">
        <div className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
          Review
        </div>
        <h2 className="mt-1 text-lg font-bold text-foreground">{title}</h2>
      </div>

      <div className="space-y-4 px-5 py-5">
        <div className="rounded-xl border bg-surface-2/60 p-4">
          <div className="text-xs text-muted-foreground">You send</div>
          <div className="text-2xl font-bold tabular-nums text-foreground">
            {formatToken(details.youSend.amount, details.youSend.token)}
          </div>
          {details.theyReceive && (
            <>
              <Separator className="my-3" />
              <div className="text-xs text-muted-foreground">
                {details.counterparty ? "Merchant receives" : "You receive"}
              </div>
              <div className="text-xl font-semibold tabular-nums text-foreground">
                {formatToken(details.theyReceive.amount, details.theyReceive.token)}
              </div>
            </>
          )}
        </div>

        <dl className="grid gap-2 text-sm">
          {details.counterparty && (
            <Line label="Merchant">
              <span className="flex items-center gap-1.5">
                {details.counterparty}
                {details.counterpartyVerified && (
                  <Badge variant="outline" className="gap-1 text-[10px]">
                    <ShieldCheck className="h-3 w-3" /> Verified
                  </Badge>
                )}
              </span>
            </Line>
          )}
          {details.method && <Line label="Method">{details.method}</Line>}
          <Line label="Rate">{details.rate ?? "Rate not confirmed"}</Line>
          <Line label="Fees">{details.fee ?? "Fees not confirmed"}</Line>
          <Line label="Reference">
            <span className="font-mono text-xs">{details.reference}</span>
          </Line>
          <Line label="Quote expires">
            {details.expiresAt && Number.isFinite(Date.parse(details.expiresAt))
              ? new Date(details.expiresAt).toLocaleString("en-CA")
              : "Not confirmed"}
          </Line>
          <Line label="Security">
            {risk ? (
              <span className="flex items-center gap-1.5">
                {risk.decision === "allow" ? (
                  <>
                    <ShieldCheck className="h-4 w-4 text-emerald-600" /> Checks passed
                  </>
                ) : risk.decision === "step_up" ? (
                  <>
                    <Lock className="h-4 w-4 text-amber-600" /> Additional verification required
                  </>
                ) : (
                  <>
                    <ShieldAlert className="h-4 w-4 text-destructive" /> Needs review
                  </>
                )}
              </span>
            ) : (
              "Running checks…"
            )}
          </Line>
        </dl>

        {risk && risk.decision !== "allow" && (
          <div className="rounded-xl border border-amber-300/60 bg-amber-50 p-4 text-sm dark:bg-amber-950/20">
            <div className="font-semibold text-foreground">
              {risk.decision === "step_up"
                ? "Additional verification is not available yet. Please contact support."
                : risk.decision === "manual_review"
                  ? "Our team needs to review this first"
                  : "We can't continue with this payment"}
            </div>
            <ul className="mt-2 list-disc space-y-1 pl-4 text-muted-foreground">
              {risk.rules.slice(0, 3).map((r) => (
                <li key={r.rule}>{r.detail}</li>
              ))}
            </ul>
          </div>
        )}

        {(!details.rate?.trim() || !details.fee?.trim()) && (
          <p role="alert" className="text-sm text-muted-foreground">
            Payment confirmation is unavailable until the server provides the rate and fees.
          </p>
        )}
        {quoteExpired && (
          <p role="alert" className="text-sm text-muted-foreground">
            Payment confirmation is unavailable without a current, unexpired server quote.
          </p>
        )}
      </div>

      <div className="flex flex-col gap-2 border-t bg-surface px-5 py-4 sm:flex-row-reverse">
        <Button className="flex-1" onClick={onConfirm} disabled={busy || blocked || !risk}>
          {busy ? "Processing…" : confirmLabel}
        </Button>
        <Button variant="outline" className="flex-1" onClick={onBack} disabled={busy}>
          Back
        </Button>
      </div>
    </Card>
  );
}

function Line({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-dashed py-1.5 last:border-0">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-right font-medium text-foreground">{children}</dd>
    </div>
  );
}
