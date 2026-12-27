import { useState } from "react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { STAGE_LABEL, nextStages, type FulfillmentStage } from "@/lib/order-fulfillment";

// Merchant control to record the next delivery step of a paid order.
// The server RPC enforces owner-only, paid-only and forward-only rules.
export function MerchantOrderStageControl({
  orderId,
  orderStatus,
  recorded,
  onUpdated,
}: {
  orderId: string;
  orderStatus: string;
  recorded: FulfillmentStage[];
  onUpdated: () => void;
}) {
  const options = orderStatus === "paid" ? nextStages(recorded) : [];
  const [stage, setStage] = useState<FulfillmentStage | "">("");
  const [busy, setBusy] = useState(false);
  const current = recorded.length ? recorded[recorded.length - 1] : null;

  if (options.length === 0) {
    return (
      <span className="text-xs text-muted-foreground">{current ? STAGE_LABEL[current] : "—"}</span>
    );
  }

  async function save() {
    if (!stage) return;
    setBusy(true);
    const { error } = await supabase.rpc("merchant_advance_order_stage" as any, {
      p_order_id: orderId,
      p_stage: stage,
      p_note: null,
    });
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success(`Order marked: ${STAGE_LABEL[stage]}`);
    setStage("");
    onUpdated();
  }

  return (
    <div className="flex items-center gap-2">
      {current && (
        <span className="hidden text-xs text-muted-foreground md:inline">
          {STAGE_LABEL[current]} →
        </span>
      )}
      <select
        aria-label="Next delivery step"
        className="rounded-md border border-input bg-background px-2 py-1 text-xs"
        value={stage}
        onChange={(e) => setStage(e.target.value as FulfillmentStage)}
      >
        <option value="">Next step…</option>
        {options.map((s) => (
          <option key={s} value={s}>
            {STAGE_LABEL[s]}
          </option>
        ))}
      </select>
      <Button size="sm" variant="outline" disabled={!stage || busy} onClick={save}>
        Update
      </Button>
    </div>
  );
}
