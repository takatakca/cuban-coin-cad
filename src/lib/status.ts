/**
 * Customer-facing language layer.
 * Never surface raw database enums, risk scores or internal terminology.
 */

export type Tone = "neutral" | "progress" | "ok" | "warn" | "bad";

const DEPOSIT_STATUS: Record<string, { label: string; tone: Tone; help: string }> = {
  awaiting_payment: {
    label: "Waiting for transfer",
    tone: "neutral",
    help: "Send your e-Transfer with the exact reference so we can match it.",
  },
  pending: {
    label: "Waiting for transfer",
    tone: "neutral",
    help: "We haven't received your transfer yet.",
  },
  detected: {
    label: "Transfer detected",
    tone: "progress",
    help: "We've seen your transfer and are matching it to your account.",
  },
  matched: {
    label: "Transfer detected",
    tone: "progress",
    help: "Your transfer is matched and moving to review.",
  },
  processing: {
    label: "Under review",
    tone: "progress",
    help: "A team member is confirming the details.",
  },
  review: {
    label: "Under review",
    tone: "progress",
    help: "A team member is confirming the details.",
  },
  payment_pending: {
    label: "Under review",
    tone: "progress",
    help: "A team member is confirming the details.",
  },
  confirmed: { label: "Money added", tone: "ok", help: "The amount is available in your balance." },
  completed: { label: "Money added", tone: "ok", help: "The amount is available in your balance." },
  rejected: {
    label: "Needs attention",
    tone: "bad",
    help: "We couldn't complete this. Contact support to resolve it.",
  },
  failed: {
    label: "Needs attention",
    tone: "bad",
    help: "We couldn't complete this. Contact support to resolve it.",
  },
  expired: {
    label: "Needs attention",
    tone: "bad",
    help: "This request expired. You can start a new one.",
  },
  cancelled: { label: "Cancelled", tone: "neutral", help: "This request was cancelled." },
};

export function depositStatus(status: string | null | undefined) {
  return (
    DEPOSIT_STATUS[status ?? ""] ?? {
      label: "Under review",
      tone: "progress" as Tone,
      help: "We're checking this for you.",
    }
  );
}

export const DEPOSIT_STEPS = [
  "Waiting for transfer",
  "Transfer detected",
  "Under review",
  "Money added",
] as const;

export function depositStepIndex(status: string | null | undefined) {
  const label = depositStatus(status).label;
  const i = DEPOSIT_STEPS.indexOf(label as (typeof DEPOSIT_STEPS)[number]);
  return i < 0 ? 2 : i;
}

export type RiskDecision = "allow" | "step_up" | "manual_review" | "block";

export const RISK_LANGUAGE: Record<RiskDecision, { label: string; tone: Tone; body: string }> = {
  allow: {
    label: "Ready to confirm",
    tone: "ok",
    body: "Our security checks passed. Review the details, then confirm.",
  },
  step_up: {
    label: "Confirm your identity to continue",
    tone: "warn",
    body: "For your protection we need one more confirmation before this goes through.",
  },
  manual_review: {
    label: "This transaction needs review",
    tone: "warn",
    body: "A team member will look at this shortly. Nothing has left your balance.",
  },
  block: {
    label: "We couldn't approve this transaction",
    tone: "bad",
    body: "This request can't continue right now. Your balance has not changed.",
  },
};

export function riskLanguage(decision: string | null | undefined) {
  return RISK_LANGUAGE[(decision as RiskDecision) ?? "allow"] ?? RISK_LANGUAGE.allow;
}

export const TONE_CLASS: Record<Tone, string> = {
  neutral: "bg-surface-2 text-muted-foreground",
  progress: "bg-primary/10 text-primary",
  ok: "bg-success/10 text-success",
  warn: "bg-warning/15 text-warning",
  bad: "bg-destructive/10 text-destructive",
};

/** Generic order / payment status → customer language. */
export function paymentStatus(status: string | null | undefined): { label: string; tone: Tone } {
  switch (status) {
    case "paid":
    case "completed":
    case "confirmed":
    case "resolved":
    case "approved":
      return { label: "Completed", tone: "ok" };
    case "pending":
    case "processing":
    case "requested":
      return { label: "Processing", tone: "progress" };
    case "manual_review":
    case "in_review":
    case "reviewing":
    case "open":
    case "held":
      return { label: "Under review", tone: "warn" };
    case "rejected":
    case "failed":
    case "blocked":
    case "cancelled":
    case "expired":
      return { label: "Needs attention", tone: "bad" };
    default:
      return { label: "Under review", tone: "progress" };
  }
}
