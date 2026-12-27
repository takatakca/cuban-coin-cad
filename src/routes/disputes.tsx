import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { SiteLayout } from "@/components/SiteLayout";
import { RequireAuth } from "@/components/RequireAuth";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/disputes")({
  head: () => ({ meta: [{ title: "My disputes — Canada Coin Token" }] }),
  component: () => (
    <RequireAuth>
      <Disputes />
    </RequireAuth>
  ),
});

function Disputes() {
  const { user } = useAuth();
  const [disputes, setDisputes] = useState<any[]>([]);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const { data } = await supabase
        .from("disputes")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });
      setDisputes(data ?? []);
    })();
  }, [user]);

  return (
    <SiteLayout>
      <div className="container mx-auto max-w-3xl px-4 py-12">
        <h1 className="text-3xl font-bold text-secondary">My disputes</h1>
        {disputes.length === 0 ? (
          <Card className="mt-8 p-8 text-center text-muted-foreground">No disputes opened.</Card>
        ) : (
          <div className="mt-6 space-y-3">
            {disputes.map((d) => (
              <Card key={d.id} className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-medium">{d.reason || "Dispute"}</div>
                    <div className="text-xs text-muted-foreground">
                      {new Date(d.created_at).toLocaleString()}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="capitalize">
                      {d.status.replace(/_/g, " ")}
                    </Badge>
                    <Button asChild size="sm" variant="outline">
                      <Link to="/orders/$orderId" params={{ orderId: d.order_id }}>
                        View order
                      </Link>
                    </Button>
                  </div>
                </div>
                {d.customer_message && <div className="mt-2 text-sm">{d.customer_message}</div>}
                {d.merchant_response && (
                  <div className="mt-1 text-sm text-muted-foreground">
                    <b>Merchant:</b> {d.merchant_response}
                  </div>
                )}
                {d.admin_resolution && (
                  <div className="mt-1 text-sm text-muted-foreground">
                    <b>Admin:</b> {d.admin_resolution}
                  </div>
                )}
              </Card>
            ))}
          </div>
        )}
      </div>
    </SiteLayout>
  );
}
