import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState, useCallback } from "react";
import { SiteLayout } from "@/components/SiteLayout";
import { RequireAuth } from "@/components/RequireAuth";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { toast } from "sonner";
import { OrderFulfillmentTimeline } from "@/components/OrderFulfillmentTimeline";

export const Route = createFileRoute("/orders/$orderId")({
  head: () => ({ meta: [{ title: "Order — Canada Coin Token" }] }),
  component: () => (
    <RequireAuth>
      <OrderDetail />
    </RequireAuth>
  ),
});

function OrderDetail() {
  const { orderId } = Route.useParams();
  const { user } = useAuth();
  const [order, setOrder] = useState<any>(null);
  const [items, setItems] = useState<any[]>([]);
  const [refunds, setRefunds] = useState<any[]>([]);
  const [disputes, setDisputes] = useState<any[]>([]);
  const [refundOpen, setRefundOpen] = useState(false);
  const [disputeOpen, setDisputeOpen] = useState(false);
  const [refundAmount, setRefundAmount] = useState("");
  const [refundReason, setRefundReason] = useState("");
  const [disputeReason, setDisputeReason] = useState("");
  const [disputeMsg, setDisputeMsg] = useState("");

  const load = useCallback(async () => {
    const [{ data: o }, { data: it }, { data: rf }, { data: dp }] = await Promise.all([
      supabase
        .from("orders")
        .select("*, merchants:merchant_id(business_name,country)")
        .eq("id", orderId)
        .maybeSingle(),
      supabase.from("order_items").select("*, products:product_id(title)").eq("order_id", orderId),
      supabase
        .from("refunds")
        .select("*")
        .eq("order_id", orderId)
        .order("created_at", { ascending: false }),
      supabase
        .from("disputes")
        .select("*")
        .eq("order_id", orderId)
        .order("created_at", { ascending: false }),
    ]);
    setOrder(o);
    setItems(it ?? []);
    setRefunds(rf ?? []);
    setDisputes(dp ?? []);
    if (o) setRefundAmount(String(o.total_cct));
  }, [orderId]);

  useEffect(() => {
    load();
  }, [load]);

  async function submitRefund() {
    const { error } = await supabase.rpc("request_refund", {
      p_order_id: orderId,
      p_amount: Number(refundAmount),
      p_reason: refundReason,
    });
    if (error) return toast.error(error.message);
    toast.success("Refund requested");
    setRefundOpen(false);
    setRefundReason("");
    load();
  }
  async function submitDispute() {
    const { error } = await supabase.rpc("open_dispute", {
      p_order_id: orderId,
      p_reason: disputeReason,
      p_message: disputeMsg,
    });
    if (error) return toast.error(error.message);
    toast.success("Dispute opened");
    setDisputeOpen(false);
    setDisputeReason("");
    setDisputeMsg("");
    load();
  }

  if (!order) {
    return (
      <SiteLayout>
        <div className="container mx-auto px-4 py-12">Loading…</div>
      </SiteLayout>
    );
  }

  const isOwner = order.customer_user_id === user?.id;
  const hasOpenRefund = refunds.some((r) => ["requested", "approved"].includes(r.status));
  const hasOpenDispute = disputes.some((d) =>
    ["open", "merchant_responded", "admin_review"].includes(d.status),
  );

  return (
    <SiteLayout>
      <div className="container mx-auto max-w-3xl px-4 py-12">
        <Link to="/orders" className="text-sm text-muted-foreground hover:text-primary">
          ← Back to orders
        </Link>
        <h1 className="mt-2 text-2xl font-bold text-secondary">Order #{order.id.slice(0, 8)}</h1>
        <div className="mt-1 flex items-center gap-2 text-sm">
          <Badge variant="outline" className="capitalize">
            {order.status}
          </Badge>
          <span className="text-muted-foreground">
            {new Date(order.created_at).toLocaleString()}
          </span>
        </div>

        <Card className="mt-6 p-5">
          <div className="text-sm text-muted-foreground">Merchant</div>
          <div className="font-medium">
            {order.merchants?.business_name} · {order.merchants?.country}
          </div>
          <div className="mt-4 divide-y divide-border text-sm">
            {items.map((it) => (
              <div key={it.id} className="flex justify-between py-2">
                <span>
                  {it.products?.title ?? "Item"} × {it.quantity}
                </span>
                <span className="font-medium">
                  {Number(it.unit_price_cct * it.quantity).toFixed(2)}
                </span>
              </div>
            ))}
            <div className="flex justify-between pt-3 text-base font-semibold">
              <span>Total</span>
              <span>{Number(order.total_cct).toFixed(2)}</span>
            </div>
          </div>
        </Card>

        <OrderFulfillmentTimeline orderId={orderId} orderStatus={order.status} />

        {isOwner && order.status === "pending" && (
          <Card className="mt-4 border-primary/30 p-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="font-medium text-secondary">Pay with Solana (devnet)</div>
                <div className="text-xs text-muted-foreground">
                  Generate a Solana Pay QR for Phantom on devnet.
                </div>
              </div>
              <Button asChild>
                <Link to="/pay/$orderId" params={{ orderId }}>
                  Solana Pay
                </Link>
              </Button>
            </div>
          </Card>
        )}

        {isOwner && (
          <div className="mt-4 flex gap-2">
            <Button
              onClick={() => setRefundOpen(true)}
              disabled={hasOpenRefund || order.status === "refunded"}
              variant="outline"
              className="flex-1"
            >
              Request refund
            </Button>
            <Button
              onClick={() => setDisputeOpen(true)}
              disabled={hasOpenDispute}
              variant="outline"
              className="flex-1"
            >
              Open dispute
            </Button>
          </div>
        )}

        {refunds.length > 0 && (
          <Card className="mt-6 p-5">
            <h2 className="font-semibold text-secondary">Refunds</h2>
            <ul className="mt-3 divide-y divide-border text-sm">
              {refunds.map((r) => (
                <li key={r.id} className="py-3">
                  <div className="flex items-center justify-between">
                    <span>
                      {Number(r.amount).toFixed(2)} {r.token_symbol}
                    </span>
                    <Badge variant="outline" className="capitalize">
                      {r.status}
                    </Badge>
                  </div>
                  {r.reason && (
                    <div className="mt-1 text-xs text-muted-foreground">Reason: {r.reason}</div>
                  )}
                  {r.merchant_notes && (
                    <div className="mt-1 text-xs">Merchant: {r.merchant_notes}</div>
                  )}
                  {r.admin_notes && <div className="mt-1 text-xs">Admin: {r.admin_notes}</div>}
                </li>
              ))}
            </ul>
          </Card>
        )}

        {disputes.length > 0 && (
          <Card className="mt-4 p-5">
            <h2 className="font-semibold text-secondary">Disputes</h2>
            <ul className="mt-3 divide-y divide-border text-sm">
              {disputes.map((d) => (
                <li key={d.id} className="py-3">
                  <div className="flex items-center justify-between">
                    <span className="capitalize">{d.reason}</span>
                    <Badge variant="outline" className="capitalize">
                      {d.status.replace(/_/g, " ")}
                    </Badge>
                  </div>
                  {d.customer_message && (
                    <div className="mt-1 text-xs">
                      <b>You:</b> {d.customer_message}
                    </div>
                  )}
                  {d.merchant_response && (
                    <div className="mt-1 text-xs">
                      <b>Merchant:</b> {d.merchant_response}
                    </div>
                  )}
                  {d.admin_resolution && (
                    <div className="mt-1 text-xs">
                      <b>Admin:</b> {d.admin_resolution}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </Card>
        )}

        <Dialog open={refundOpen} onOpenChange={setRefundOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Request refund</DialogTitle>
            </DialogHeader>
            <div className="space-y-3 text-sm">
              <div>
                <Label>Amount</Label>
                <Input
                  type="number"
                  value={refundAmount}
                  onChange={(e) => setRefundAmount(e.target.value)}
                />
              </div>
              <div>
                <Label>Reason</Label>
                <Textarea
                  rows={3}
                  value={refundReason}
                  onChange={(e) => setRefundReason(e.target.value)}
                />
              </div>
              <Button onClick={submitRefund} className="w-full">
                Submit refund request
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        <Dialog open={disputeOpen} onOpenChange={setDisputeOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Open dispute</DialogTitle>
            </DialogHeader>
            <div className="space-y-3 text-sm">
              <div>
                <Label>Reason</Label>
                <Input
                  value={disputeReason}
                  onChange={(e) => setDisputeReason(e.target.value)}
                  placeholder="Item not received, wrong item, etc."
                />
              </div>
              <div>
                <Label>Details</Label>
                <Textarea
                  rows={4}
                  value={disputeMsg}
                  onChange={(e) => setDisputeMsg(e.target.value)}
                />
              </div>
              <Button onClick={submitDispute} className="w-full">
                Open dispute
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </SiteLayout>
  );
}
