import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState, useCallback } from "react";
import { useServerFn } from "@tanstack/react-start";
import { QRCodeSVG } from "qrcode.react";
import { SiteLayout } from "@/components/SiteLayout";
import { RequireAuth } from "@/components/RequireAuth";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { supabase } from "@/integrations/supabase/client";
import { createSolanaPayRequest } from "@/lib/solana-pay.functions";
import { loadPilotSettings } from "@/lib/pilot";
import { toast } from "sonner";

export const Route = createFileRoute("/pay/$orderId")({
  head: () => ({ meta: [{ title: "Solana Pay — Canada Coin Token" }] }),
  component: () => (
    <RequireAuth>
      <PayPage />
    </RequireAuth>
  ),
});

function PayPage() {
  const { orderId } = Route.useParams();
  const createReq = useServerFn(createSolanaPayRequest);
  const [order, setOrder] = useState<any>(null);
  const [request, setRequest] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const loadOrder = useCallback(async () => {
    const { data: o } = await supabase
      .from("orders")
      .select("*, merchants:merchant_id(business_name,country)")
      .eq("id", orderId)
      .maybeSingle();
    setOrder(o);
    const { data: existing } = await supabase
      .from("solana_payment_requests" as any)
      .select("*")
      .eq("order_id", orderId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (existing) setRequest(existing);
  }, [orderId]);

  useEffect(() => { loadOrder(); }, [loadOrder]);

  // Poll for status while pending
  useEffect(() => {
    if (!request || request.status === "confirmed" || request.status === "failed") return;
    const t = setInterval(async () => {
      const { data } = await supabase
        .from("solana_payment_requests" as any)
        .select("*")
        .eq("id", request.id)
        .maybeSingle();
      if (data) setRequest(data);
    }, 5000);
    return () => clearInterval(t);
  }, [request]);

  async function generate() {
    const ps = await loadPilotSettings(true);
    if (ps.pilot_mode_enabled && !ps.pilot_solana_pay_enabled) {
      return toast.error("Solana Pay is paused during the pilot.");
    }
    setLoading(true);
    try {
      const res = await createReq({ data: { orderId } });
      // refetch full row
      const { data } = await supabase
        .from("solana_payment_requests" as any)
        .select("*")
        .eq("id", res.id)
        .maybeSingle();
      setRequest(data);
      toast.success("Payment request created");
    } catch (e: any) {
      toast.error(e?.message ?? "Failed to create payment request");
    } finally {
      setLoading(false);
    }
  }

  if (!order) {
    return <SiteLayout><div className="container mx-auto px-4 py-12">Loading…</div></SiteLayout>;
  }

  const statusColor: Record<string, string> = {
    pending: "outline", detected: "secondary", confirmed: "default", expired: "destructive", failed: "destructive",
  };
  const expired = request && new Date(request.expires_at) < new Date() && request.status !== "confirmed";

  return (
    <SiteLayout>
      <div className="container mx-auto max-w-2xl px-4 py-12">
        <Link to="/orders/$orderId" params={{ orderId }} className="text-sm text-muted-foreground hover:text-primary">
          ← Back to order
        </Link>
        <h1 className="mt-2 text-2xl font-bold text-secondary">Pay with Solana</h1>

        <Alert className="mt-4 border-amber-500/40 bg-amber-500/10">
          <AlertTitle>Devnet only</AlertTitle>
          <AlertDescription>
            This is a Solana <b>devnet</b> test payment. No real value is transferred.
          </AlertDescription>
        </Alert>

        <Card className="mt-6 p-5">
          <div className="text-sm text-muted-foreground">Merchant</div>
          <div className="font-medium">{order.merchants?.business_name} · {order.merchants?.country}</div>
          <div className="mt-3 flex justify-between text-sm">
            <span className="text-muted-foreground">Order</span>
            <span className="font-mono">{order.id.slice(0, 8)}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Total</span>
            <span className="font-semibold">{Number(order.total_cct).toFixed(2)}</span>
          </div>
        </Card>

        {!request ? (
          <Card className="mt-4 p-5 text-center">
            <p className="text-sm text-muted-foreground">No active Solana Pay request for this order.</p>
            <Button onClick={generate} disabled={loading || order.status !== "pending"} className="mt-3">
              {loading ? "Generating…" : "Generate Solana Pay QR"}
            </Button>
          </Card>
        ) : (
          <Card className="mt-4 p-5">
            <div className="flex items-center justify-between">
              <Badge variant={statusColor[request.status] as any} className="capitalize">
                {expired && request.status === "pending" ? "expired" : request.status}
              </Badge>
              <span className="text-xs text-muted-foreground">
                Expires {new Date(request.expires_at).toLocaleTimeString()}
              </span>
            </div>
            <div className="mt-4 flex justify-center rounded-lg bg-white p-4">
              <QRCodeSVG value={request.solana_pay_url} size={240} includeMargin />
            </div>
            <div className="mt-4 space-y-1 text-xs text-muted-foreground">
              <div><b>Token:</b> {request.token_symbol}</div>
              <div><b>Amount:</b> {Number(request.amount).toFixed(2)}</div>
              <div className="break-all"><b>Recipient:</b> {request.recipient_address}</div>
              <div className="break-all"><b>Reference:</b> {request.reference_key}</div>
              {request.signature && (
                <div className="break-all"><b>Signature:</b> {request.signature}</div>
              )}
            </div>
            <div className="mt-4 flex gap-2">
              <Button asChild variant="outline" className="flex-1">
                <a href={request.solana_pay_url}>Open in wallet</a>
              </Button>
              {(request.status === "failed" || expired) && (
                <Button onClick={generate} disabled={loading} className="flex-1">
                  Regenerate
                </Button>
              )}
            </div>
            {request.status === "confirmed" && (
              <Alert className="mt-4 border-green-500/40 bg-green-500/10">
                <AlertTitle>Payment confirmed</AlertTitle>
                <AlertDescription>Your order has been marked paid.</AlertDescription>
              </Alert>
            )}
          </Card>
        )}

        <div className="mt-4 text-center">
          <Link to="/orders/$orderId" params={{ orderId }} className="text-sm text-primary underline">
            Pay from internal wallet instead
          </Link>
        </div>
      </div>
    </SiteLayout>
  );
}
