import { ArrowRight, BadgeCheck, Check, Repeat, Store } from "lucide-react";

/**
 * A composed preview of the real product surfaces: purchasing power, balances,
 * conversion, merchant payment, a marketplace listing and a confirmation.
 * Static presentation only — illustrative figures are labelled as a preview.
 */
export function ProductComposite() {
  return (
    <div className="relative select-none">
      <div className="cc-hairline relative z-10 border bg-card p-5 shadow-[var(--shadow-elegant)] sm:p-6">
        <div className="flex items-center justify-between">
          <span className="cc-label">Purchasing power</span>
          <span className="inline-flex items-center gap-1 border border-success/20 bg-success/10 px-2 py-0.5 text-[10px] font-semibold text-success">
            <span className="h-1.5 w-1.5 rounded-full bg-success" /> Protected
          </span>
        </div>
        <div className="cc-num mt-1.5 text-[2.35rem] font-extrabold leading-none text-foreground">
          33,840
          <span className="ml-1.5 text-base font-semibold text-muted-foreground">
            total credits
          </span>
        </div>

        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          <BalanceTile symbol="CCT" name="Canada" amount="28,000.00" />
          <BalanceTile symbol="CCPT" name="Cuba" amount="5,840.00" />
        </div>

        <div className="cc-hairline mt-4 border bg-surface p-4">
          <div className="flex items-center gap-2">
            <Repeat className="h-3.5 w-3.5 text-primary" />
            <span className="cc-label">Convert</span>
          </div>
          <div className="mt-2 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3">
            <div className="min-w-0">
              <div className="cc-num truncate text-lg font-bold text-foreground">2,000.00</div>
              <div className="text-[11px] text-muted-foreground">CCT</div>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground" />
            <div className="min-w-0 text-right">
              <div className="cc-num truncate text-lg font-bold text-foreground">2,000.00</div>
              <div className="text-[11px] text-muted-foreground">CCPT</div>
            </div>
          </div>
        </div>

        <div className="cc-hairline mt-3 grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 border bg-surface p-4">
          <span className="grid h-9 w-9 shrink-0 place-items-center bg-navy text-secondary-foreground">
            <Store className="h-4 w-4" />
          </span>
          <span className="min-w-0">
            <span className="flex items-center gap-1.5">
              <span className="truncate text-sm font-semibold text-foreground">Havana Market</span>
              <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-primary" />
            </span>
            <span className="block truncate text-[11px] text-muted-foreground">
              Verified merchant · Grocery
            </span>
          </span>
          <span className="cc-num shrink-0 text-sm font-bold text-foreground">500 CCPT</span>
        </div>
      </div>

      <div className="cc-hairline relative z-20 -mt-4 ml-6 mr-2 border bg-card p-4 shadow-[var(--shadow-card)] sm:ml-10">
        <div className="flex items-center gap-3">
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-success/12 text-success">
            <Check className="h-4 w-4" />
          </span>
          <span className="min-w-0">
            <span className="block truncate text-sm font-semibold text-foreground">
              Payment completed
            </span>
            <span className="block truncate text-[11px] text-muted-foreground">
              Receipt CCT-4F2A19C0 · Under 3 seconds
            </span>
          </span>
        </div>
      </div>

      <p className="mt-4 text-center text-[11px] text-muted-foreground">
        Interface preview. Figures are illustrative.
      </p>
    </div>
  );
}

function BalanceTile({ symbol, name, amount }: { symbol: string; name: string; amount: string }) {
  return (
    <div className="cc-hairline border bg-surface p-4">
      <div className="flex items-center justify-between">
        <span className="cc-label">{symbol}</span>
        <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
          {name}
        </span>
      </div>
      <div className="cc-num mt-1 text-xl font-bold text-foreground">{amount}</div>
    </div>
  );
}
