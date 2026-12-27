import { AlertTriangle } from "lucide-react";

export function LegalDisclaimer({ variant = "default" }: { variant?: "default" | "compact" }) {
  if (variant === "compact") {
    return (
      <div className="rounded-md border border-amber-300/60 bg-amber-50 px-3 py-2 text-xs text-amber-900">
        CCT and CCPT are closed-loop merchant utility credits — not investments, securities, or
        guaranteed-value instruments. No Canada cash-out. Accounts may be frozen for compliance.
      </div>
    );
  }
  return (
    <div className="flex gap-3 rounded-lg border border-amber-300/60 bg-amber-50 p-4 text-sm text-amber-900">
      <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
      <div>
        <div className="font-semibold">Closed-loop utility credits — not an investment.</div>
        <p className="mt-1 opacity-90">
          CCT and CCPT are non-transferable merchant utility credits used to pay approved merchants
          on the Canada Coin Token platform. They have no guaranteed value, are not securities, and
          Canada users cannot redeem them for cash. Merchant settlements are compliance-reviewed.
          Cuba-related settlements require legal authorization. Accounts and transactions may be
          frozen, rejected, or refunded for compliance or security reasons.
        </p>
      </div>
    </div>
  );
}
