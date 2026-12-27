import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { Badge } from "@/components/ui/badge";
import { Store } from "lucide-react";

type Item = {
  id: string;
  title: string;
  description: string | null;
  price_cct: number;
  image_url: string | null;
  merchants: { id: string; business_name: string; country: string; city: string | null } | null;
};

export function MarketplacePreview() {
  const [items, setItems] = useState<Item[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data } = await supabase
        .from("products")
        .select(
          "id, title, description, price_cct, image_url, merchants!inner(id, business_name, country, city, status)",
        )
        .eq("active", true)
        .eq("merchants.status", "approved")
        .order("created_at", { ascending: false })
        .limit(6);
      if (!cancelled) setItems((data as unknown as Item[]) ?? []);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  if (items !== null && items.length === 0) {
    return (
      <div className="cc-hairline rounded-2xl border border-dashed bg-surface p-10 text-center">
        <Store className="mx-auto h-6 w-6 text-muted-foreground" />
        <p className="mt-3 text-sm text-muted-foreground">
          Merchant listings open as pilot merchants are approved.
        </p>
        <Link
          to="/merchant/apply"
          className="mt-3 inline-block text-sm font-semibold text-primary underline-offset-4 hover:underline"
        >
          Apply as a merchant
        </Link>
      </div>
    );
  }

  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {(items ?? Array.from({ length: 3 }).map(() => null)).map((p, i) =>
        p === null ? (
          <div key={i} className="cc-hairline h-64 animate-pulse rounded-2xl border bg-surface-2" />
        ) : (
          <Link
            key={p.id}
            to="/marketplace"
            search={{ q: undefined }}
            className="group cc-hairline flex flex-col overflow-hidden border bg-card transition-all duration-300 hover:-translate-y-1 hover:border-primary hover:shadow-[var(--shadow-elegant)]"
          >
            <div className="relative aspect-[16/10] overflow-hidden bg-surface-2">
              {p.image_url ? (
                <img
                  src={p.image_url}
                  alt={p.title}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-muted-foreground">
                  <Store className="h-7 w-7" />
                </div>
              )}
              <Badge className="absolute left-3 top-3 bg-background/90 text-foreground">
                {p.merchants?.country === "CU" ? "Cuba" : "Canada"}
              </Badge>
            </div>
            <div className="flex min-w-0 flex-1 flex-col p-5">
              <div className="truncate text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                {p.merchants?.business_name ?? "Approved merchant"}
                {p.merchants?.city ? ` · ${p.merchants.city}` : ""}
              </div>
              <h3 className="mt-2 truncate font-display text-lg font-bold text-foreground">
                {p.title}
              </h3>
              {p.description && (
                <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{p.description}</p>
              )}
              <div className="mt-4 flex items-baseline gap-1 font-mono text-xl font-bold text-primary">
                {Number(p.price_cct).toLocaleString()}
                <span className="text-xs font-semibold tracking-widest text-muted-foreground">
                  {p.merchants?.country === "CU" ? "CCPT" : "CCT"}
                </span>
              </div>
            </div>
          </Link>
        ),
      )}
    </div>
  );
}
