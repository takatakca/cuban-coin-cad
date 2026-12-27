import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { STAGE_LABEL, type FulfillmentEvent } from "@/lib/order-fulfillment";

// Customer-facing delivery timeline. Hidden when the order has no recorded
// stage, or when the backing table is not yet deployed (migration pending).
export function OrderFulfillmentTimeline({
  orderId,
  orderStatus,
}: {
  orderId: string;
  orderStatus: string;
}) {
  const [events, setEvents] = useState<FulfillmentEvent[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data, error } = await (supabase as any)
        .from("order_fulfillment_events")
        .select("id,order_id,stage,note,created_at")
        .eq("order_id", orderId)
        .order("created_at", { ascending: true });
      if (!cancelled) setEvents(error ? null : ((data as FulfillmentEvent[]) ?? []));
    })();
    return () => {
      cancelled = true;
    };
  }, [orderId]);

  if (events === null) return null;
  if (events.length === 0) {
    if (orderStatus !== "paid") return null;
    return (
      <Card className="mt-6 p-5">
        <h2 className="font-semibold text-secondary">Delivery</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Paid. Waiting for the merchant to accept the order. You will get a notification at each
          step.
        </p>
      </Card>
    );
  }

  return (
    <Card className="mt-6 p-5">
      <h2 className="font-semibold text-secondary">Delivery</h2>
      <ol className="mt-3 space-y-3 border-l border-border pl-4 text-sm">
        {events.map((e) => (
          <li key={e.id} className="relative">
            <span
              aria-hidden
              className={`absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full ${
                e.stage === "delivered"
                  ? "bg-green-600"
                  : e.stage === "delivery_failed"
                    ? "bg-amber-500"
                    : "bg-primary"
              }`}
            />
            <div className="font-medium">{STAGE_LABEL[e.stage] ?? e.stage}</div>
            <div className="text-xs text-muted-foreground">
              {new Date(e.created_at).toLocaleString()}
            </div>
            {e.note && <div className="mt-1 text-xs">Merchant: {e.note}</div>}
          </li>
        ))}
      </ol>
    </Card>
  );
}
