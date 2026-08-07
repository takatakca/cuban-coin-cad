import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

type Rate = { fiat_currency: string; token: string; rate: number };

const FALLBACK: Rate[] = [
  { fiat_currency: "CAD", token: "CCT", rate: 280 },
  { fiat_currency: "USD", token: "CCT", rate: 310 },
  { fiat_currency: "EUR", token: "CCT", rate: 320 },
];

export function RateStrip() {
  const [rates, setRates] = useState<Rate[]>(FALLBACK);
  const [live, setLive] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data } = await supabase
        .from("exchange_rates")
        .select("fiat_currency, token, rate")
        .eq("active", true)
        .order("created_at", { ascending: false });
      if (cancelled || !data?.length) return;
      const seen = new Set<string>();
      const uniq: Rate[] = [];
      for (const r of data as Rate[]) {
        const k = `${r.fiat_currency}-${r.token}`;
        if (seen.has(k)) continue;
        seen.add(k);
        uniq.push({ ...r, rate: Number(r.rate) });
      }
      setRates(uniq.slice(0, 8));
      setLive(true);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const items = [...rates, ...rates];

  return (
    <div className="cc-hairline overflow-hidden border-y bg-surface/60 backdrop-blur">
      <div className="container mx-auto grid grid-cols-[auto_minmax(0,1fr)] items-center gap-4 px-4 py-3">
        <div className="flex shrink-0 items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
          <span className={`h-1.5 w-1.5 rounded-full bg-primary ${live ? "cc-pulse-soft" : ""}`} />
          {live ? "Live rates" : "Indicative rates"}
        </div>
        <div className="min-w-0 overflow-hidden">
          <div className="cc-marquee flex w-max items-center gap-8">
            {items.map((r, i) => (
              <span key={i} className="flex items-baseline gap-2 whitespace-nowrap text-sm">
                <span className="font-semibold text-foreground">1 {r.fiat_currency}</span>
                <span className="text-muted-foreground">=</span>
                <span className="font-mono font-semibold text-primary">
                  {r.rate.toLocaleString(undefined, { maximumFractionDigits: 2 })} {r.token}
                </span>
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
