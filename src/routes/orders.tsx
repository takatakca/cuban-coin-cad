import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { SiteLayout } from "@/components/SiteLayout";
import { RequireAuth } from "@/components/RequireAuth";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/orders")({
  head: () => ({ meta: [{ title: "My orders — Canada Coin Token" }] }),
  component: () => (
    <RequireAuth>
      <Orders />
    </RequireAuth>
  ),
});

function Orders() {
  const { user } = useAuth();
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data } = await supabase
        .from("orders")
        .select("*, merchants:merchant_id(business_name,country)")
        .eq("customer_user_id", user.id)
        .order("created_at", { ascending: false });
      setOrders(data ?? []);
      setLoading(false);
    })();
  }, [user]);

  return (
    <SiteLayout>
      <div className="container mx-auto max-w-4xl px-4 py-12">
        <h1 className="text-3xl font-bold text-secondary">My orders</h1>
        <p className="mt-1 text-muted-foreground">View, refund or dispute your purchases.</p>
        {loading ? (
          <p className="mt-8 text-muted-foreground">Loading…</p>
        ) : orders.length === 0 ? (
          <Card className="mt-8 p-8 text-center text-muted-foreground">No orders yet.</Card>
        ) : (
          <div className="mt-6 space-y-3">
            {orders.map((o) => (
              <Card key={o.id} className="flex items-center justify-between p-4">
                <div>
                  <div className="font-mono text-xs text-muted-foreground">#{o.id.slice(0, 8)}</div>
                  <div className="font-medium text-secondary">
                    {o.merchants?.business_name ?? "Merchant"}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {new Date(o.created_at).toLocaleString()}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <div className="font-semibold">{Number(o.total_cct).toFixed(2)}</div>
                    <Badge variant="outline" className="capitalize">
                      {o.status}
                    </Badge>
                  </div>
                  <Button asChild size="sm" variant="outline">
                    <Link to="/orders/$orderId" params={{ orderId: o.id }}>
                      Open
                    </Link>
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </SiteLayout>
  );
}
