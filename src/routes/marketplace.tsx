import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { SiteLayout } from "@/components/SiteLayout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { toast } from "sonner";

export const Route = createFileRoute("/marketplace")({
  head: () => ({
    meta: [
      { title: "Marketplace — Canada Coin Token" },
      { name: "description", content: "Browse approved Canadian and Cuban merchants. Pay with CCT directly." },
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
  merchants: { id: string; business_name: string; country: string };
}

function Marketplace() {
  const { user } = useAuth();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [buying, setBuying] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const { data } = await supabase
        .from("products")
        .select("id, title, description, price_cct, image_url, merchants!inner(id, business_name, country, status)")
        .eq("active", true)
        .eq("merchants.status", "approved")
        .order("created_at", { ascending: false });
      setProducts((data as any) ?? []);
      setLoading(false);
    })();
  }, []);

  async function handleBuy(p: Product) {
    if (!user) {
      toast.error("Please log in first");
      return;
    }
    setBuying(p.id);
    // Get wallet
    const { data: w } = await supabase.from("wallets").select("id").eq("user_id", user.id).single();
    if (!w) {
      toast.error("Wallet not found");
      setBuying(null);
      return;
    }
    const { data: bal } = await supabase
      .from("wallet_balances")
      .select("balance")
      .eq("wallet_id", w.id)
      .eq("token", "CCT")
      .single();
    if (!bal || Number(bal.balance) < Number(p.price_cct)) {
      toast.error("Insufficient CCT balance. Please top up.");
      setBuying(null);
      return;
    }
    // Create order
    const { data: order, error } = await supabase
      .from("orders")
      .insert({
        customer_user_id: user.id,
        merchant_id: p.merchants.id,
        total_cct: p.price_cct,
        status: "paid",
      })
      .select()
      .single();
    if (error || !order) {
      toast.error(error?.message ?? "Order failed");
      setBuying(null);
      return;
    }
    await supabase.from("order_items").insert({
      order_id: order.id,
      product_id: p.id,
      quantity: 1,
      unit_price_cct: p.price_cct,
    });
    // Debit balance
    const newBalance = Number(bal.balance) - Number(p.price_cct);
    await supabase.from("wallet_balances").update({ balance: newBalance, updated_at: new Date().toISOString() }).eq("wallet_id", w.id).eq("token", "CCT");
    setBuying(null);
    toast.success("Order placed!");
  }

  return (
    <SiteLayout>
      <div className="container mx-auto px-4 py-12">
        <h1 className="text-3xl font-bold text-secondary">Marketplace</h1>
        <p className="mt-1 text-muted-foreground">Approved merchants only. Spend CCT instantly.</p>

        {loading ? (
          <p className="mt-12 text-center text-muted-foreground">Loading…</p>
        ) : products.length === 0 ? (
          <Card className="mt-12 p-12 text-center">
            <p className="text-lg font-medium text-secondary">No products listed yet</p>
            <p className="mt-2 text-sm text-muted-foreground">Approved merchants haven't published items. Check back soon.</p>
            <Button className="mt-6" asChild>
              <Link to="/merchant/apply">Become a merchant</Link>
            </Button>
          </Card>
        ) : (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {products.map((p) => (
              <Card key={p.id} className="overflow-hidden">
                <div className="aspect-video bg-muted">
                  {p.image_url && <img src={p.image_url} alt={p.title} className="h-full w-full object-cover" />}
                </div>
                <div className="p-5">
                  <div className="text-xs uppercase tracking-wider text-muted-foreground">
                    {p.merchants.business_name} · {p.merchants.country}
                  </div>
                  <h3 className="mt-1 font-semibold text-secondary">{p.title}</h3>
                  {p.description && <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{p.description}</p>}
                  <div className="mt-4 flex items-center justify-between">
                    <div className="text-lg font-bold text-primary">{Number(p.price_cct).toFixed(2)} CCT</div>
                    <Button size="sm" disabled={buying === p.id} onClick={() => handleBuy(p)}>
                      {buying === p.id ? "..." : "Buy"}
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </SiteLayout>
  );
}
