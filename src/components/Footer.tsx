import { Link } from "@tanstack/react-router";
import { Coins } from "lucide-react";

const COLUMNS = [
  {
    heading: "Product",
    links: [
      { to: "/marketplace", label: "Marketplace" },
      { to: "/buy", label: "Buy CCT" },
      { to: "/wallet", label: "Wallet" },
      { to: "/merchant/apply", label: "Merchant program" },
      { to: "/fees", label: "Fees" },
    ],
  },
  {
    heading: "Legal",
    links: [
      { to: "/terms", label: "Terms of Service" },
      { to: "/privacy", label: "Privacy Policy" },
      { to: "/risk-disclosure", label: "Risk Disclosure" },
      { to: "/acceptable-use", label: "Acceptable Use" },
      { to: "/merchant-agreement", label: "Merchant Agreement" },
    ],
  },
  {
    heading: "Compliance",
    links: [
      { to: "/compliance", label: "Compliance program" },
      { to: "/security", label: "Account security" },
      { to: "/about", label: "About the corridor" },
      { to: "/feedback", label: "Pilot feedback" },
    ],
  },
] as const;

export function Footer() {
  return (
    <footer className="cc-grain relative border-t border-white/10 bg-navy text-secondary-foreground">
      <div className="container relative mx-auto px-4 py-16">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1.4fr)_repeat(3,minmax(0,1fr))]">
          <div className="min-w-0">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground">
                <Coins className="h-[18px] w-[18px]" />
              </span>
              <span className="truncate text-base font-extrabold tracking-tight">
                Canada Coin Token
              </span>
            </div>
            <p className="mt-4 max-w-sm text-sm leading-relaxed opacity-70">
              A compliance-first Canada–Cuba merchant payment corridor built on closed-loop utility
              tokens. Value moves to real businesses — never to a trading desk.
            </p>
            <div className="mt-6 flex flex-wrap gap-2">
              {["KYC required", "FINTRAC-aligned", "Sanctions screening", "Devnet pilot"].map(
                (t) => (
                  <span
                    key={t}
                    className="rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider opacity-80"
                  >
                    {t}
                  </span>
                ),
              )}
            </div>
          </div>

          {COLUMNS.map((col) => (
            <div key={col.heading} className="min-w-0">
              <h4 className="text-[11px] font-bold uppercase tracking-[0.2em] text-primary">
                {col.heading}
              </h4>
              <ul className="mt-4 space-y-2.5 text-sm">
                {col.links.map((l) => (
                  <li key={l.to}>
                    <Link
                      to={l.to}
                      className="opacity-75 transition-opacity hover:opacity-100 hover:underline underline-offset-4"
                    >
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-12 grid gap-3 border-t border-white/10 pt-6 text-xs leading-relaxed opacity-60 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
          <p className="min-w-0">
            CCT and CCPT are closed-loop merchant utility credits — not investments, securities, or
            guaranteed-value instruments. No Canada cash-out. Solana features operate on devnet only
            during the pilot.
          </p>
          <p className="shrink-0">© {new Date().getFullYear()} Canada Coin Token</p>
        </div>
      </div>
    </footer>
  );
}
