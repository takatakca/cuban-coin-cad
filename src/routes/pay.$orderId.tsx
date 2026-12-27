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
import { StepSequence } from "@/components/flow/StepSequence";
import { supabase } from "@/integrations/supabase/client";
import { createSolanaPayRequest } from "@/lib/solana-pay.functions";
import { loadPilotSettings } from "@/lib/pilot";
import { ArrowLeft, CheckCircle2, FlaskConical, ScanLine } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/pay/$orderId")({
  head: () => ({ meta: [{ title: "Solana Pay — Canada Coin Token" }] }),
  component: () => (
    <RequireAuth>
      <PayPage />
    </RequireAuth>
  ),
});

const GENERATE_STEPS = [
  "Checking pilot availability",
  "Creating the payment request",
  "Reserving a unique reference",
  "Preparing your QR code",
];

function PayPage() {
  const { orderId } = Route.useParams();
  const createReq = useServerFn(createSolanaPayRequest);
  const [order, setOrder] = useState<any>(null);
  const [request, setRequest] = useState<any>(null);
  const [generating, setGenerating] = useState(false);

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

  useEffect(() => {
    loadOrder();
  }, [loadOrder]);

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
    setGenerating(true);
    try {
      const res = await createReq({ data: { orderId } });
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
      setGenerating(false);
    }
  }

  if (!order) {
    return (
      <SiteLayout>
        <div className="container mx-auto px-4 py-12 text-muted-foreground">Loading…</div>
      </SiteLayout>
    );
  }

  const statusColor: Record<string, string> = {
    pending: "outline",
    detected: "secondary",
    confirmed: "default",
    expired: "destructive",
    failed: "destructive",
  };
  const expired =
    request && new Date(request.expires_at) < new Date() && request.status !== "confirmed";
  const confirmed = request?.status === "confirmed";

  return (
    <SiteLayout>
      <div className="container mx-auto max-w-2xl px-4 py-10 sm:py-14">
        <Link
          to="/orders/$orderId"
          params={{ orderId }}
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to order
        </Link>

        <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="cc-label">Payment</p>
            <h1 className="mt-1 font-display text-2xl font-bold tracking-tight sm:text-3xl">
              Pay with Solana
            </h1>
          </div>
          <Badge variant={confirmed ? "default" : "outline"} className="capitalize">
            {request
              ? expired && request.status === "pending"
                ? "expired"
                : request.status
              : "not started"}
          </Badge>
        </div>

        <Alert className="mt-5 border-warning/40 bg-warning-soft">
          <FlaskConical className="h-4 w-4 text-warning" />
          <AlertTitle>Devnet only</AlertTitle>
          <AlertDescription>
            This is a Solana <b>devnet</b> test payment. No real value is transferred.
          </AlertDescription>
        </Alert>

        {/* Order summary */}
        <Card className="mt-5 rounded-2xl p-5 shadow-[var(--shadow-card)]">
          <div className="cc-label">Merchant</div>
          <div className="mt-1 font-medium">
            {order.merchants?.business_name} · {order.merchants?.country}
          </div>
          <div className="mt-4 space-y-2 border-t border-hairline pt-4 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Order</span>
              <span className="font-mono text-xs">{order.id.slice(0, 8)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Total</span>
              <span className="cc-num text-base font-semibold">
                {Number(order.total_cct).toFixed(2)}
              </span>
            </div>
          </div>
        </Card>

        {/* Step 1: generate */}
        {!request && !generating && (
          <Card className="mt-4 rounded-2xl p-6 text-center shadow-[var(--shadow-card)]">
            <ScanLine className="mx-auto h-8 w-8 text-muted-foreground" />
            <p className="mt-3 text-sm text-muted-foreground">
              No active Solana Pay request for this order yet.
            </p>
            <Button
              onClick={generate}
              disabled={order.status !== "pending"}
              className="mt-4 rounded-full px-6"
            >
              Generate payment QR
            </Button>
          </Card>
        )}

        {generating && (
          <Card className="mt-4 rounded-2xl p-6 shadow-[var(--shadow-card)]">
            <div className="cc-label">Preparing your payment</div>
            <StepSequence steps={GENERATE_STEPS} className="mt-4" interval={650} />
          </Card>
        )}

        {/* Step 2: scan & confirm */}
        {request && !generating && (
          <Card className="mt-4 rounded-2xl p-5 shadow-[var(--shadow-card)]">
            <div className="flex items-center justify-between">
              <div className="cc-label">Scan with your wallet</div>
              <span className="text-xs text-muted-foreground">
                Expires {new Date(request.expires_at).toLocaleTimeString()}
              </span>
            </div>
            <div className="mt-4 flex justify-center rounded-xl bg-white p-4">
              <QRCodeSVG value={request.solana_pay_url} size={240} includeMargin />
            </div>

            {!confirmed && !expired && request.status !== "failed" && (
              <div className="mt-4 rounded-xl bg-surface p-4">
                <StepSequence
                  steps={[
                    "Waiting for your wallet",
                    "Detecting the transaction",
                    "Confirming on devnet",
                  ]}
                  running={false}
                  interval={0}
                  className="[&_li]:opacity-100 [&_svg]:hidden [&_li:first-child_span:first-child]:bg-primary/10 [&_li:first-child_span:first-child]:text-primary"
                />
                <p className="mt-2 text-xs text-muted-foreground">
                  This page updates automatically once the payment is detected.
                </p>
              </div>
            )}

            <div className="mt-4 space-y-1.5 border-t border-hairline pt-4 text-xs text-muted-foreground">
              <div className="flex justify-between">
                <span>Token</span>
                <span className="font-medium text-foreground">{request.token_symbol}</span>
              </div>
              <div className="flex justify-between">
                <span>Amount</span>
                <span className="cc-num font-medium text-foreground">
                  {Number(request.amount).toFixed(2)}
                </span>
              </div>
              <div className="break-all">
                <span className="font-medium text-foreground">Recipient:</span>{" "}
                {request.recipient_address}
              </div>
              <div className="break-all">
                <span className="font-medium text-foreground">Reference:</span>{" "}
                {request.reference_key}
              </div>
              {request.signature && (
                <div className="break-all">
                  <span className="font-medium text-foreground">Signature:</span>{" "}
                  {request.signature}
                </div>
              )}
            </div>

            <div className="mt-4 flex gap-2">
              <Button asChild variant="outline" className="flex-1 rounded-full">
                <a href={request.solana_pay_url}>Open in wallet</a>
              </Button>
              {(request.status === "failed" || expired) && (
                <Button onClick={generate} className="flex-1 rounded-full">
                  Regenerate
                </Button>
              )}
            </div>

            {confirmed && (
              <Alert className="mt-4 border-success/40 bg-success-soft">
                <CheckCircle2 className="h-4 w-4 text-success" />
                <AlertTitle>Payment confirmed</AlertTitle>
                <AlertDescription>Your order has been marked paid.</AlertDescription>
              </Alert>
            )}
          </Card>
        )}

        <div className="mt-5 text-center">
          <Link
            to="/orders/$orderId"
            params={{ orderId }}
            className="text-sm text-primary underline"
          >
            Pay from internal wallet instead
          </Link>
        </div>
      </div>
    </SiteLayout>
  );
}
