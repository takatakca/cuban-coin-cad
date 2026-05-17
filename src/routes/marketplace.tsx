import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, useCallback } from "react";
import { SiteLayout } from "@/components/SiteLayout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ConvertButton } from "@/components/ConvertButton";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { toast } from "sonner";

export const Route = createFileRoute("/marketplace")({
  head: () => ({
    meta: [
      { title: "Marketplace — Canada Coin Token" },
      { name: "description", content: "Browse approved Canadian and Cuban merchants. Pay with CCT or CCPT." },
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
  merchants: { id: string; business_name: string; country: string; cuba_redemption_allowed: boolean };
}

function Marketplace() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [buying, setBuying] = useState<string | null>(null);
  const [cct, setCct] = useState(0);
  const [ccpt, setCcpt] = useState(0);

  const loadBalances = useCallback(async () => {
    if (!user) return;
    const { data: w } = await supabase.from("wallets").select("id").eq("user_id", user.id).maybeSingle();
    if (!w) return;
    const { data: balances } = await supabase.from("wallet_balances").select("token,balance").eq("wallet_id", w.id);
    let c = 0, p = 0;
    balances?.forEach((b) => {
      if (b.token === "CCT") c = Number(b.balance);
      if (b.token === "CCPT") p = Number(b.balance);
    });
    setCct(c); setCcpt(p);
  }, [user]);

  useEffect(() => {
    (async () => {
      const { data } = await supabase
        .from("products")
        .select("id, title, description, price_cct, image_url, merchants!inner(id, business_name, country, status, cuba_redemption_allowed)")
        .eq("active", true)
        .eq("merchants.status", "approved")
        .order("created_at", { ascending: false });
      setProducts((data as any) ?? []);
      setLoading(false);
    })();
  }, []);

  useEffect(() => { loadBalances(); }, [loadBalances]);

  async function handleBuy(p: Product) {
    if (!user) return toast.error("Please log in first");
    const isCuba = p.merchants.country === "CU";
    if (isCuba && !p.merchants.cuba_redemption_allowed) {
      return toast.error("Merchant not approved for Cuba redemption.");
    }
    const token = isCuba ? "CCPT" : "CCT";
    if (token === "CCPT" && ccpt < p.price_cct) {
      return toast.error("Need CCPT for this purchase. Convert CCT to CCPT first.");
    }
    if (token === "CCT" && cct < p.price_cct) {
      return toast.error("Insufficient CCT balance.");
    }
    setBuying(p.id);
    const { error } = await supabase.rpc("purchase_product", {
      p_product_id: p.id, p_quantity: 1, p_token: token as any,
    });
    setBuying(null);
    if (error) return toast.error(error.message);
    toast.success(`Order placed (paid in ${token})`);
    loadBalances();
  }

  return (
    <SiteLayout>
      <div className="container mx-auto px-4 py-12">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-3xl font-bold text-secondary">Marketplace</h1>
            <p className="mt-1 text-muted-foreground">Approved merchants only. Cuba redemption requires CCPT.</p>
          </div>
          {user && (
            <Card className="flex items-center gap-4 px-4 py-2 text-sm">
              <div><span className="text-muted-foreground">CCT:</span> <b>{cct.toFixed(2)}</b></div>
              <div><span className="text-muted-foreground">CCPT:</span> <b>{ccpt.toFixed(2)}</b></div>
              {cct > 0 && <ConvertButton amount={Math.min(cct, 100)} onDone={loadBalances} label="Convert 100 CCT → CCPT" />}
            </Card>
          )}
        </div>

        {loading ? (
          <p className="mt-12 text-center text-muted-foreground">Loading…</p>
        ) : products.length === 0 ? (
          <Card className="mt-12 p-12 text-center">
            <p className="text-lg font-medium text-secondary">No products listed yet</p>
            <p className="mt-2 text-sm text-muted-foreground">Approved merchants haven't published items. Check back soon.</p>
            <Button className="mt-6" asChild><Link to="/merchant/apply">Become a merchant</Link></Button>
          </Card>
        ) : (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((p) => {
              const isCuba = p.merchants.country === "CU";
              const requiresCcpt = isCuba;
              const insufficientCcpt = requiresCcpt && ccpt < p.price_cct;
              return (
                <Card key={p.id} className="overflow-hidden">
                  <div className="aspect-video bg-muted">
                    {p.image_url && <img src={p.image_url} alt={p.title} className="h-full w-full object-cover" />}
                  </div>
                  <div className="p-5">
                    <div className="flex items-center justify-between text-xs uppercase tracking-wider text-muted-foreground">
                      <span>{p.merchants.business_name} · {p.merchants.country}</span>
                      {requiresCcpt && <Badge variant="secondary">CCPT only</Badge>}
                    </div>
                    <h3 className="mt-1 font-semibold text-secondary">{p.title}</h3>
                    {p.description && <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{p.description}</p>}
                    <div className="mt-4 flex items-center justify-between">
                      <div className="text-lg font-bold text-primary">
                        {Number(p.price_cct).toFixed(2)} {requiresCcpt ? "CCPT" : "CCT"}
                      </div>
                      <div className="flex gap-2">
                        <Button size="sm" disabled={buying === p.id} onClick={() => handleBuy(p)}>
                          {buying === p.id ? "..." : "Buy"}
                        </Button>
                        <Button size="sm" variant="outline" disabled={!user || buying === p.id} onClick={async () => {
                          if (!user) return toast.error("Please log in first");
                          setBuying(p.id);
                          const { data, error } = await supabase.rpc("create_pending_order_for_solana_pay" as any, {
                            p_product_id: p.id, p_quantity: 1,
                          });
                          setBuying(null);
                          if (error) return toast.error(error.message);
                          navigate({ to: "/pay/$orderId", params: { orderId: data as string } });
                        }}>Solana Pay</Button>
                      </div>
                    </div>
                    {insufficientCcpt && user && cct >= p.price_cct && (
                      <div className="mt-3 flex items-center justify-between rounded-md bg-muted p-2 text-xs">
                        <span>Need CCPT to checkout</span>
                        <ConvertButton amount={p.price_cct} onDone={loadBalances} label={`Convert ${p.price_cct} CCT`} />
                      </div>
                    )}
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </SiteLayout>
  );
}
