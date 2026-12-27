import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { PageFrame } from "@/components/app/PageFrame";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { supabase } from "@/integrations/supabase/client";
import { formatToken } from "@/lib/money";
import { BadgeCheck, MapPin, Store } from "lucide-react";

export const Route = createFileRoute("/m/$merchantId")({
  head: () => ({
    meta: [
      { title: "Merchant — Canada Coin Token" },
      {
        name: "description",
        content: "A participating merchant storefront: products, accepted tokens and location.",
      },
      { property: "og:title", content: "Merchant — Canada Coin Token" },
      {
        property: "og:description",
        content: "Browse this merchant's products and pay with CCT or CCPT.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: MerchantStorefront,
});

interface Merchant {
  id: string;
  business_name: string;
  description: string | null;
  city: string | null;
  country: string;
  business_type: string | null;
  cuba_redemption_allowed: boolean;
}

interface FulfillmentProfile {
  minimum_order_amount: number;
  delivery_fee_amount: number;
  fulfillment_modes: string[];
  service_regions: string[];
  estimated_fulfillment: string | null;
}

interface Product {
  id: string;
  title: string;
  description: string | null;
  price_cct: number;
  image_url: string | null;
}

function MerchantStorefront() {
  const { merchantId } = Route.useParams();
  const [merchant, setMerchant] = useState<Merchant | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [fulfillment, setFulfillment] = useState<FulfillmentProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"store" | "about" | "policies">("store");

  useEffect(() => {
    (async () => {
      const [m, p, f] = await Promise.all([
        supabase
          .from("merchants")
          .select("id,business_name,description,city,country,business_type,cuba_redemption_allowed")
          .eq("id", merchantId)
          .eq("status", "approved")
          .maybeSingle(),
        supabase
          .from("products")
          .select("id,title,description,price_cct,image_url")
          .eq("merchant_id", merchantId)
          .eq("active", true)
          .order("created_at", { ascending: false }),
        supabase
          .from("merchant_fulfillment_profiles")
          .select(
            "minimum_order_amount,delivery_fee_amount,fulfillment_modes,service_regions,estimated_fulfillment",
          )
          .eq("merchant_id", merchantId)
          .maybeSingle(),
      ]);
      setMerchant(m.data as unknown as Merchant | null);
      setProducts((p.data as unknown as Product[]) ?? []);
      setFulfillment(f.data as unknown as FulfillmentProfile | null);
      setLoading(false);
    })();
  }, [merchantId]);

  const cuba = merchant?.country === "CU";
  const token = cuba ? "CCPT" : "CCT";

  if (loading) {
    return (
      <PageFrame title="Merchant">
        <div className="mx-auto max-w-5xl space-y-6">
          <Skeleton className="h-48 w-full rounded-3xl" />
          <Skeleton className="h-64 w-full rounded-2xl" />
        </div>
      </PageFrame>
    );
  }

  if (!merchant) {
    return (
      <PageFrame title="Merchant">
        <div className="cc-hairline mx-auto max-w-lg rounded-2xl border bg-background p-12 text-center">
          <Store className="mx-auto h-6 w-6 text-muted-foreground" />
          <p className="mt-3 font-medium text-foreground">This storefront isn't available</p>
          <Button className="mt-5" asChild>
            <Link to="/marketplace" search={{ q: undefined }}>
              Back to marketplace
            </Link>
          </Button>
        </div>
      </PageFrame>
    );
  }

  return (
    <PageFrame title={merchant.business_name}>
      <div className="mx-auto max-w-5xl">
        <div className="cc-hairline overflow-hidden rounded-3xl border bg-background">
          {(() => {
            const banner = products.find((p) => p.image_url)?.image_url;
            return (
              <div className="relative h-36 w-full overflow-hidden sm:h-48">
                {banner ? (
                  <>
                    <img src={banner} alt="" aria-hidden className="h-full w-full object-cover" />
                    <div
                      className="absolute inset-0"
                      style={{ background: "var(--hero-overlay)" }}
                    />
                  </>
                ) : (
                  <div
                    className="h-full w-full"
                    style={{
                      background: cuba
                        ? "linear-gradient(120deg, var(--navy), var(--cuba))"
                        : "var(--gradient-hero)",
                    }}
                  />
                )}
              </div>
            );
          })()}
          <div className="grid grid-cols-[auto_minmax(0,1fr)] gap-4 px-5 pb-5 sm:px-7 sm:pb-6">
            <span className="-mt-8 grid h-16 w-16 shrink-0 place-items-center rounded-2xl border-4 border-background bg-surface-2 text-lg font-bold text-foreground">
              {merchant.business_name.slice(0, 2).toUpperCase()}
            </span>
            <div className="min-w-0 pt-3">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="truncate font-display text-2xl leading-tight tracking-tight text-foreground sm:text-3xl">
                  {merchant.business_name}
                </h2>
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-success-soft px-2 py-0.5 text-[11px] font-semibold text-success">
                  <BadgeCheck className="h-3 w-3" /> Verified merchant
                </span>
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3 w-3" />
                  {merchant.city ? `${merchant.city}, ` : ""}
                  {cuba ? "Cuba" : "Canada"}
                </span>
                <span className="cc-label">Accepts {token}</span>
              </div>
            </div>
          </div>
          <div className="cc-hairline flex gap-1 border-t px-3 py-2">
            {(["store", "about", "policies"] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTab(t)}
                aria-pressed={tab === t}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold capitalize transition-colors ${
                  tab === t
                    ? "bg-surface-2 text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        {tab === "store" && (
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {products.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                This merchant hasn't published items yet.
              </p>
            ) : (
              products.map((p) => (
                <div
                  key={p.id}
                  className="cc-hairline cc-lift overflow-hidden rounded-2xl border bg-background"
                >
                  <div className="aspect-[4/3] overflow-hidden bg-surface-2">
                    {p.image_url ? (
                      <img
                        src={p.image_url}
                        alt={p.title}
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="grid h-full w-full place-items-center text-muted-foreground">
                        <Store className="h-6 w-6" />
                      </div>
                    )}
                  </div>
                  <div className="p-4">
                    <div className="truncate text-sm font-semibold text-foreground">{p.title}</div>
                    {p.description && (
                      <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                        {p.description}
                      </p>
                    )}
                    <div className="cc-num mt-3 text-base font-bold text-foreground">
                      {formatToken(p.price_cct, token)}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {tab === "about" && (
          <div className="cc-hairline mt-6 rounded-2xl border bg-background p-6 text-sm leading-relaxed text-muted-foreground">
            {merchant.description || "This merchant hasn't added a description yet."}
          </div>
        )}

        {tab === "policies" && (
          <div className="cc-hairline mt-6 space-y-3 rounded-2xl border bg-background p-6 text-sm leading-relaxed text-muted-foreground">
            <p>
              Payments are made in {token} from your Canada Coin Token balance. Orders are confirmed
              by the merchant.
            </p>
            {fulfillment ? (
              <div className="space-y-2 rounded-xl border border-border p-4 text-foreground">
                <p>
                  <strong>Fulfillment:</strong> {fulfillment.fulfillment_modes.join(", ")}
                </p>
                <p>
                  <strong>Minimum order:</strong>{" "}
                  {Number(fulfillment.minimum_order_amount).toFixed(2)} {token}
                </p>
                <p>
                  <strong>Delivery fee:</strong>{" "}
                  {Number(fulfillment.delivery_fee_amount).toFixed(2)} {token}
                </p>
                {fulfillment.estimated_fulfillment && (
                  <p>
                    <strong>Estimated timing:</strong> {fulfillment.estimated_fulfillment}
                  </p>
                )}
                {fulfillment.service_regions.length > 0 && (
                  <p>
                    <strong>Service regions:</strong> {fulfillment.service_regions.join(", ")}
                  </p>
                )}
                <p className="text-xs text-muted-foreground">
                  Merchant-provided information. Confirm availability and final terms with the
                  merchant before payment.
                </p>
              </div>
            ) : (
              <p>No fulfillment details have been published by this merchant yet.</p>
            )}
            <p>
              If something goes wrong, you can open a dispute from your order. Verify the merchant
              and amount before confirming any payment.
            </p>
          </div>
        )}

        <div className="cc-hairline sticky bottom-16 z-20 mt-6 flex items-center justify-between gap-3 rounded-2xl border bg-background/95 p-3 backdrop-blur lg:static lg:bottom-auto">
          <span className="min-w-0 truncate text-xs text-muted-foreground">
            Pay this merchant in {token}
          </span>
          <Button size="sm" asChild>
            <Link to="/transfer" search={{ intent: "pay" } as never}>
              Pay merchant
            </Link>
          </Button>
        </div>
      </div>
    </PageFrame>
  );
}
