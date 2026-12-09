// Order fulfillment stages (migration 20261209090000_order_fulfillment_timeline.sql).
// Informational only: they never change orders.status, balances or settlements.
// Server rules mirrored here for the UI; the RPC merchant_advance_order_stage
// is the authority (owner-only, paid orders only, forward-only, closes on a final stage).

export const FULFILLMENT_STAGES = [
  "accepted",
  "preparing",
  "out_for_delivery",
  "delivered",
  "delivery_failed",
] as const;

export type FulfillmentStage = (typeof FULFILLMENT_STAGES)[number];

export const STAGE_LABEL: Record<FulfillmentStage, string> = {
  accepted: "Accepted by merchant",
  preparing: "Being prepared",
  out_for_delivery: "Out for delivery",
  delivered: "Delivered",
  delivery_failed: "Delivery failed",
};

const RANK: Record<FulfillmentStage, number> = {
  accepted: 1,
  preparing: 2,
  out_for_delivery: 3,
  delivered: 4,
  delivery_failed: 4,
};

export function isFinalStage(stage: FulfillmentStage): boolean {
  return RANK[stage] === 4;
}

/** Stages a merchant may still record, given the stages already recorded. */
export function nextStages(recorded: FulfillmentStage[]): FulfillmentStage[] {
  const max = recorded.reduce((m, s) => Math.max(m, RANK[s]), 0);
  if (max >= 4) return [];
  return FULFILLMENT_STAGES.filter((s) => RANK[s] > max);
}

export type FulfillmentEvent = {
  id: string;
  order_id: string;
  stage: FulfillmentStage;
  note: string | null;
  created_at: string;
};
