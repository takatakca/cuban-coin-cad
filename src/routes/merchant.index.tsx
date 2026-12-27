import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { SiteLayout } from "@/components/SiteLayout";
import { RequireAuth } from "@/components/RequireAuth";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { MerchantSettlementSection } from "@/components/MerchantSettlementSection";
import { PilotTasksWidget } from "@/components/PilotTasksWidget";
import { toast } from "sonner";
import { MerchantOrderStageControl } from "@/components/MerchantOrderStageControl";
import type { FulfillmentStage } from "@/lib/order-fulfillment";

export const Route = createFileRoute("/merchant/")({
  head: () => ({ meta: [{ title: "Merchant dashboard — Canada Coin Token" }] }),
  component: () => (
    <RequireAuth>
      <MerchantDashboard />
    </RequireAuth>
  ),
});

function MerchantDashboard() {
  const { user } = useAuth();
  const [merchant, setMerchant] = useState<any>(null);
  const [products, setProducts] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [stagesByOrder, setStagesByOrder] = useState<Record<string, FulfillmentStage[]>>({});
  const [title, setTitle] = useState("");
  const [price, setPrice] = useState("");
  const [desc, setDesc] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [solWallet, setSolWallet] = useState("");
  const [minimumOrder, setMinimumOrder] = useState("0");
  const [deliveryFee, setDeliveryFee] = useState("0");
  const [fulfillmentModes, setFulfillmentModes] = useState("pickup, delivery");
  const [serviceRegions, setServiceRegions] = useState("");
  const [fulfillmentWindow, setFulfillmentWindow] = useState("");

  async function saveSolWallet() {
    if (!merchant) return;
    const { error } = await supabase.rpc("merchant_set_solana_wallet" as any, {
      p_merchant_id: merchant.id,
      p_address: solWallet.trim(),
    });
    if (error) return toast.error(error.message);
    toast.success("Solana devnet wallet saved");
    load();
  }

  async function load() {
    if (!user) return;
    const { data: m } = await supabase
      .from("merchants")
      .select("*")
      .eq("owner_user_id", user.id)
      .maybeSingle();
    setMerchant(m);
    if (m) {
      setSolWallet(m.solana_wallet_address ?? "");
      const { data: fp } = await supabase
        .from("merchant_fulfillment_profiles")
        .select("*")
        .eq("merchant_id", m.id)
        .maybeSingle();
      setMinimumOrder(String(fp?.minimum_order_amount ?? 0));
      setDeliveryFee(String(fp?.delivery_fee_amount ?? 0));
      setFulfillmentModes((fp?.fulfillment_modes ?? ["pickup", "delivery"]).join(", "));
      setServiceRegions((fp?.service_regions ?? []).join("\n"));
      setFulfillmentWindow(fp?.estimated_fulfillment ?? "");
      const { data: p } = await supabase
        .from("products")
        .select("*")
        .eq("merchant_id", m.id)
        .order("created_at", { ascending: false });
      setProducts(p ?? []);
      const { data: o } = await supabase
        .from("orders")
        .select("*")
        .eq("merchant_id", m.id)
        .order("created_at", { ascending: false })
        .limit(20);
      setOrders(o ?? []);
      // Delivery steps (table absent until migration 20261209090000 is applied: ignore errors).
      const ids = (o ?? []).map((x: any) => x.id);
      if (ids.length) {
        const { data: ev, error: evErr } = await (supabase as any)
          .from("order_fulfillment_events")
          .select("order_id,stage,created_at")
          .in("order_id", ids)
          .order("created_at", { ascending: true });
        const map: Record<string, FulfillmentStage[]> = {};
        if (!evErr) for (const e of ev ?? []) (map[e.order_id] ??= []).push(e.stage);
        setStagesByOrder(map);
      }
    }
  }

  useEffect(() => {
    load();
  }, [user]);

  async function addProduct(e: React.FormEvent) {
    e.preventDefault();
    if (!merchant) return;
    const { error } = await supabase.from("products").insert({
      merchant_id: merchant.id,
      title,
      description: desc,
      price_cct: parseFloat(price),
      image_url: imageUrl || null,
      active: true,
    });
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Product added");
    setTitle("");
    setPrice("");
    setDesc("");
    setImageUrl("");
    load();
  }

  async function saveFulfillment(e: React.FormEvent) {
    e.preventDefault();
    if (!merchant) return;
    const min = Number(minimumOrder);
    const fee = Number(deliveryFee);
    const modes = [
      ...new Set(
        fulfillmentModes
          .split(",")
          .map((x) => x.trim().toLowerCase())
          .filter(Boolean),
      ),
    ];
    const regions = [
      ...new Set(
        serviceRegions
          .split("\n")
          .map((x) => x.trim())
          .filter(Boolean),
      ),
    ];
    const allowed = new Set(["pickup", "delivery", "onsite", "digital"]);
    if (
      !Number.isFinite(min) ||
      min < 0 ||
      !Number.isFinite(fee) ||
      fee < 0 ||
      modes.length < 1 ||
      modes.length > 4 ||
      modes.some((x) => !allowed.has(x)) ||
      regions.length > 20 ||
      regions.some((x) => x.length > 80) ||
      fulfillmentWindow.length > 160
    ) {
      toast.error("Check amounts, fulfillment modes and service regions");
      return;
    }
    const { error } = await supabase.from("merchant_fulfillment_profiles").upsert(
      {
        merchant_id: merchant.id,
        minimum_order_amount: min,
        delivery_fee_amount: fee,
        fulfillment_modes: modes,
        service_regions: regions,
        estimated_fulfillment: fulfillmentWindow.trim() || null,
      },
      { onConflict: "merchant_id" },
    );
    if (error) return toast.error(error.message);
    toast.success("Store policies saved");
    load();
  }

  async function toggleProduct(id: string, active: boolean) {
    await supabase.from("products").update({ active: !active }).eq("id", id);
    load();
  }

  if (!merchant) {
    return (
      <SiteLayout>
        <div className="container mx-auto max-w-2xl px-4 py-16 text-center">
          <h1 className="text-3xl font-bold text-secondary">No merchant profile yet</h1>
          <p className="mt-2 text-muted-foreground">Apply to start accepting CCT.</p>
          <Button asChild className="mt-6">
            <Link to="/merchant/apply">Apply now</Link>
          </Button>
        </div>
      </SiteLayout>
    );
  }

  return (
    <SiteLayout>
      <div className="container mx-auto px-4 py-12">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-secondary">{merchant.business_name}</h1>
            <p className="mt-1 text-sm text-muted-foreground">{merchant.country} merchant</p>
          </div>
          <Badge
            variant={merchant.status === "approved" ? "default" : "secondary"}
            className="capitalize"
          >
            {merchant.status}
          </Badge>
        </div>

        {merchant.status !== "approved" && (
          <Card className="mt-6 border-primary/40 bg-accent p-6">
            <p className="text-sm font-medium text-secondary">
              Your merchant account is <strong>{merchant.status}</strong>. You can prepare products
              but they will only show in the marketplace once approved.
            </p>
          </Card>
        )}

        <div className="mt-6">
          <PilotTasksWidget type="merchant" />
        </div>

        <div className="mt-10 grid gap-8 lg:grid-cols-2">
          <Card className="p-6">
            <h2 className="text-lg font-semibold text-secondary">Add a product</h2>
            <form onSubmit={addProduct} className="mt-4 space-y-3">
              <div>
                <Label>Title</Label>
                <Input required value={title} onChange={(e) => setTitle(e.target.value)} />
              </div>
              <div>
                <Label>Price (CCT)</Label>
                <Input
                  required
                  type="number"
                  min="0"
                  step="0.01"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                />
              </div>
              <div>
                <Label>Description</Label>
                <Textarea rows={3} value={desc} onChange={(e) => setDesc(e.target.value)} />
              </div>
              <div>
                <Label>Image URL (optional)</Label>
                <Input value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} />
              </div>
              <Button type="submit" className="w-full">
                Add product
              </Button>
            </form>
          </Card>

          <Card className="p-6">
            <h2 className="text-lg font-semibold text-secondary">
              Your products ({products.length})
            </h2>
            {products.length === 0 ? (
              <p className="mt-4 text-sm text-muted-foreground">None yet.</p>
            ) : (
              <ul className="mt-4 divide-y divide-border">
                {products.map((p) => (
                  <li key={p.id} className="flex items-center justify-between py-3">
                    <div>
                      <div className="font-medium">{p.title}</div>
                      <div className="text-sm text-primary">
                        {Number(p.price_cct).toFixed(2)} CCT
                      </div>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => toggleProduct(p.id, p.active)}
                    >
                      {p.active ? "Disable" : "Enable"}
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <Card className="mt-8 p-6">
          <h2 className="text-lg font-semibold text-secondary">Recent orders</h2>
          {orders.length === 0 ? (
            <p className="mt-4 text-sm text-muted-foreground">No orders yet.</p>
          ) : (
            <table className="mt-4 w-full text-sm">
              <thead className="text-left text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="py-2">Order</th>
                  <th>Status</th>
                  <th>Delivery</th>
                  <th>Date</th>
                  <th className="text-right">Total</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o.id} className="border-t border-border">
                    <td className="py-3 font-mono text-xs">{o.id.slice(0, 8)}</td>
                    <td className="capitalize">{o.status}</td>
                    <td>
                      <MerchantOrderStageControl
                        orderId={o.id}
                        orderStatus={o.status}
                        recorded={stagesByOrder[o.id] ?? []}
                        onUpdated={load}
                      />
                    </td>
                    <td>{new Date(o.created_at).toLocaleDateString()}</td>
                    <td className="text-right font-semibold">
                      {Number(o.total_cct).toFixed(2)} CCT
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Card>

        <Card className="mt-8 p-6">
          <h2 className="text-lg font-semibold text-secondary">Solana Pay (devnet)</h2>
          <p className="mt-1 text-xs text-amber-600">
            Devnet only. Use a Phantom devnet wallet — do not paste a mainnet address.
          </p>
          <div className="mt-4 flex gap-2">
            <Input
              placeholder="Solana wallet address (devnet)"
              value={solWallet}
              onChange={(e) => setSolWallet(e.target.value)}
            />
            <Button onClick={saveSolWallet} disabled={!solWallet.trim()}>
              Save
            </Button>
          </div>
          {merchant.solana_wallet_address && (
            <div className="mt-3 text-xs text-muted-foreground">
              Current: <span className="font-mono">{merchant.solana_wallet_address}</span>{" "}
              <Badge
                variant={merchant.solana_wallet_verified ? "default" : "outline"}
                className="ml-1"
              >
                {merchant.solana_wallet_verified ? "verified" : "unverified"}
              </Badge>
            </div>
          )}
          {!merchant.solana_wallet_address && (
            <p className="mt-3 text-xs text-muted-foreground">
              If empty, Solana Pay orders for your store will route to the platform treasury devnet
              wallet.
            </p>
          )}
        </Card>

        <MerchantSettlementSection merchant={merchant} />
      </div>
    </SiteLayout>
  );
}
