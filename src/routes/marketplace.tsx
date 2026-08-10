import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { PageFrame } from "@/components/app/PageFrame";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { formatToken } from "@/lib/money";
import { cn } from "@/lib/utils";
import { BadgeCheck, MapPin, Search, Store } from "lucide-react";

export const Route = createFileRoute("/marketplace")({
  validateSearch: (s: Record<string, unknown>) => ({ q: typeof s.q === "string" && s.q ? s.q : undefined }),
  head: () => ({
    meta: [
      { title: "Marketplace — Canada Coin Token" },
      { name: "description", content: "Spend CCT and CCPT with participating merchants in Canada and Cuba. Browse food, services, travel, retail and experiences." },
      { property: "og:title", content: "Marketplace — Canada Coin Token" },
      { property: "og:description", content: "Participating merchants that accept CCT and CCPT." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Marketplace,
});

interface Product {
  id: string;
  title: string;
  description: string | null;
  price_cct: number;
  image_url: string | null;
  created_at: string;
  merchants: {
    id: string;
    business_name: string;
    country: string;
    city: string | null;
    business_type: string | null;
    cuba_redemption_allowed: boolean;
  };
}

const CATEGORIES = ["All", "Food", "Services", "Travel", "Retail", "Experiences"] as const;

function categoryOf(type: string | null) {
  const t = (type ?? "").toLowerCase();
  if (/food|restaurant|grocer|cafe|bakery/.test(t)) return "Food";
  if (/travel|tour|transport|taxi/.test(t)) return "Travel";
  if (/experience|event|culture/.test(t)) return "Experiences";
  if (/retail|shop|store|market/.test(t)) return "Retail";
  if (t) return "Services";
  return "Services";
}

function Marketplace() {
  const { q: initialQ } = Route.useSearch();
  const { user } = useAuth();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState(initialQ ?? "");
  const [cat, setCat] = useState<(typeof CATEGORIES)[number]>("All");
  const [balances, setBalances] = useState({ CCT: 0, CCPT: 0 });

  useEffect(() => setQ(initialQ ?? ""), [initialQ]);

  useEffect(() => {
    (async () => {
      const { data } = await supabase
        .from("products")
        .select(
          "id, title, description, price_cct, image_url, created_at, merchants!inner(id, business_name, country, city, business_type, status, cuba_redemption_allowed)",
        )
        .eq("active", true)
        .eq("merchants.status", "approved")
        .order("created_at", { ascending: false });
      setProducts((data as unknown as Product[]) ?? []);
      setLoading(false);
    })();
  }, []);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data: w } = await supabase.from("wallets").select("id").eq("user_id", user.id).maybeSingle();
      if (!w) return;
      const { data } = await supabase.from("wallet_balances").select("token,balance").eq("wallet_id", w.id);
      const next = { CCT: 0, CCPT: 0 };
      (data ?? []).forEach((b) => {
        if (b.token === "CCT") next.CCT = Number(b.balance);
        if (b.token === "CCPT") next.CCPT = Number(b.balance);
      });
      setBalances(next);
    })();
  }, [user]);

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return products.filter((p) => {
      if (cat !== "All" && categoryOf(p.merchants.business_type) !== cat) return false;
      if (!needle) return true;
      return [p.title, p.description ?? "", p.merchants.business_name, p.merchants.city ?? ""]
        .join(" ")
        .toLowerCase()
        .includes(needle);
    });
  }, [products, q, cat]);

  const cubaRail = filtered.filter((p) => p.merchants.country === "CU").slice(0, 8);
  const newest = filtered.slice(0, 8);

  return (
    <PageFrame title="Marketplace">
      <div className="mx-auto max-w-6xl px-0 py-0">
        <header className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
          <div className="min-w-0">
            <h2 className="font-display text-3xl leading-tight tracking-tight text-foreground sm:text-4xl">Marketplace</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Spend CCT and CCPT with participating merchants.
            </p>
          </div>
          {user && (
            <div className="cc-hairline flex shrink-0 gap-5 rounded-2xl border bg-background px-4 py-2.5 text-sm">
              <span>
                <span className="cc-label block">CCT</span>
                <b className="cc-num">{formatToken(balances.CCT)}</b>
              </span>
              <span>
                <span className="cc-label block">CCPT</span>
                <b className="cc-num">{formatToken(balances.CCPT)}</b>
              </span>
            </div>
          )}
        </header>

        <div className="mt-6 space-y-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search restaurants, products, services…"
              aria-label="Search the marketplace"
              className="cc-hairline h-12 w-full rounded-full border bg-background pl-10 pr-4 text-sm outline-none focus:border-ring"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCat(c)}
                aria-pressed={cat === c}
                className={cn(
                  "cc-hairline rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors",
                  cat === c
                    ? "border-foreground bg-foreground text-background"
                    : "bg-background text-muted-foreground hover:text-foreground",
                )}
              >
                {c}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <Skeleton key={i} className="h-64 w-full rounded-2xl" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="cc-hairline mt-10 rounded-2xl border bg-background p-14 text-center">
            <Store className="mx-auto h-6 w-6 text-muted-foreground" />
            <p className="mt-3 font-medium text-foreground">Nothing matches yet</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Try a different search, or check back as more merchants join the network.
            </p>
            <Button className="mt-6" asChild>
              <Link to="/merchant/apply">Become a merchant</Link>
            </Button>
          </div>
        ) : (
          <div className="mt-10 space-y-12">
            {cubaRail.length > 0 && <Rail title="Featured in Cuba" items={cubaRail} />}
            <Rail title="Popular right now" items={newest} />
            <section>
              <h3 className="text-base font-semibold text-foreground">All listings</h3>
              <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {filtered.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
            </section>
          </div>
        )}
      </div>
    </PageFrame>
  );
}

function Rail({ title, items }: { title: string; items: Product[] }) {
  return (
    <section>
      <h3 className="text-base font-semibold text-foreground">{title}</h3>
      <div className="-mx-4 mt-4 flex snap-x gap-4 overflow-x-auto px-4 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {items.map((p) => (
          <div key={p.id} className="w-[260px] shrink-0 snap-start">
            <ProductCard product={p} />
          </div>
        ))}
      </div>
    </section>
  );
}

function ProductCard({ product: p }: { product: Product }) {
  const cuba = p.merchants.country === "CU";
  return (
    <Link
      to="/m/$merchantId"
      params={{ merchantId: p.merchants.id }}
      className="cc-hairline cc-lift group block overflow-hidden rounded-2xl border bg-background"
    >
      <div className="aspect-[4/3] overflow-hidden bg-surface-2">
        {p.image_url ? (
          <img
            src={p.image_url}
            alt={p.title}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.02]"
          />
        ) : (
          <div className="grid h-full w-full place-items-center text-muted-foreground">
            <Store className="h-6 w-6" />
          </div>
        )}
      </div>
      <div className="p-4">
        <div className="truncate text-sm font-semibold text-foreground">{p.title}</div>
        <div className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
          <BadgeCheck className="h-3.5 w-3.5 text-success" />
          <span className="truncate">{p.merchants.business_name}</span>
        </div>
        <div className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
          <MapPin className="h-3 w-3" />
          <span className="truncate">
            {p.merchants.city ? `${p.merchants.city}, ` : ""}
            {cuba ? "Cuba" : "Canada"}
          </span>
        </div>
        <div className="mt-3 flex items-baseline justify-between gap-2">
          <span className="cc-num text-base font-bold text-foreground">
            {formatToken(p.price_cct, cuba ? "CCPT" : "CCT")}
          </span>
          <span className="cc-label">{cuba ? "CCPT accepted" : "CCT accepted"}</span>
        </div>
      </div>
    </Link>
  );
}
