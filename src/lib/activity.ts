import { supabase } from "@/integrations/supabase/client";

export type ActivityCategory = "money_added" | "payment" | "conversion" | "refund" | "other";

export interface ActivityDateRange {
  /** Inclusive date in the viewing customer's local calendar (YYYY-MM-DD). */
  from?: string;
  /** Inclusive end date; converted to the exclusive next-day boundary. */
  to?: string;
}

function localDayStart(value: string): Date {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new Error("Invalid activity date");
  const day = new Date(`${value}T00:00:00`);
  if (
    Number.isNaN(day.getTime()) ||
    [
      day.getFullYear(),
      String(day.getMonth() + 1).padStart(2, "0"),
      String(day.getDate()).padStart(2, "0"),
    ].join("-") !== value
  ) {
    throw new Error("Invalid activity date");
  }
  return day;
}

export function activityBounds(range: ActivityDateRange): { from?: string; until?: string } {
  const from = range.from ? localDayStart(range.from).toISOString() : undefined;
  let until: string | undefined;
  if (range.to) {
    const next = localDayStart(range.to);
    next.setDate(next.getDate() + 1);
    until = next.toISOString();
  }
  if (from && until && from >= until) throw new Error("Start date is after end date");
  return { from, until };
}

export interface ActivityItem {
  id: string;
  kind: "deposit" | "conversion" | "order" | "refund" | "solana";
  category: ActivityCategory;
  title: string;
  subtitle: string;
  createdAt: string;
  status: string;
  direction: "in" | "out" | "neutral";
  amount: number;
  token: string;
  secondary?: string;
  reference: string;
  merchant?: string;
  raw: Record<string, unknown>;
}

const STATUS_TONE: Record<string, "ok" | "review" | "bad"> = {
  confirmed: "ok",
  completed: "ok",
  paid: "ok",
  approved: "ok",
  resolved: "ok",
  pending: "review",
  payment_pending: "review",
  processing: "review",
  review: "review",
  requested: "review",
  reviewing: "review",
  matched: "review",
  open: "review",
  detected: "review",
  rejected: "bad",
  failed: "bad",
  cancelled: "bad",
  expired: "bad",
  blocked: "bad",
};

export function statusTone(status: string): "ok" | "review" | "bad" {
  return STATUS_TONE[status] ?? "review";
}

export function humanStatus(status: string) {
  return status.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase());
}

export async function fetchActivity(
  userId: string,
  range: ActivityDateRange = {},
  exact?: { kind: ActivityItem["kind"]; id: string },
): Promise<ActivityItem[]> {
  const { from, until } = activityBounds(range);
  const dateFilter = <
    T extends {
      gte(column: string, value: string): T;
      lt(column: string, value: string): T;
      eq(column: string, value: string): T;
      limit(count: number): T;
    },
  >(
    query: T,
    kind: ActivityItem["kind"],
  ): T => {
    if (exact) {
      // Receipt detail pages must find the exact owned record even if it
      // falls outside the latest 50 entries, without fetching other types.
      return exact.kind === kind ? query.eq("id", exact.id).limit(1) : query.limit(0);
    }
    let filtered = query;
    if (from) filtered = filtered.gte("created_at", from);
    if (until) filtered = filtered.lt("created_at", until);
    return filtered;
  };

  const [deposits, conversions, orders, refunds, solana] = await Promise.all([
    dateFilter(
      supabase
        .from("fiat_deposits")
        .select(
          "id,status,fiat_amount,fiat_currency,token,token_amount,method,reference_code,created_at,confirmed_at",
        )
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(50),
      "deposit",
    ),
    dateFilter(
      supabase
        .from("token_conversions")
        .select(
          "id,status,from_token,to_token,from_amount,to_amount,conversion_rate,created_at,completed_at",
        )
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(50),
      "conversion",
    ),
    dateFilter(
      supabase
        .from("orders")
        .select("id,status,total_cct,created_at,merchant_id,merchants(business_name,country)")
        .eq("customer_user_id", userId)
        .order("created_at", { ascending: false })
        .limit(50),
      "order",
    ),
    dateFilter(
      supabase
        .from("refunds")
        .select("id,status,amount,token_symbol,created_at,completed_at,order_id,reason")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(50),
      "refund",
    ),
    dateFilter(
      supabase
        .from("solana_payment_requests")
        .select("id,status,amount,token_symbol,created_at,confirmed_at,signature,order_id,network")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(50),
      "solana",
    ),
  ]);

  // A database outage must never masquerade as an empty financial ledger.
  if ([deposits, conversions, orders, refunds, solana].some((result) => result.error)) {
    throw new Error("Transaction history is temporarily unavailable");
  }

  const items: ActivityItem[] = [];

  for (const d of deposits.data ?? []) {
    items.push({
      id: `deposit_${d.id}`,
      kind: "deposit",
      category: "money_added",
      title: d.method === "interac" ? "Interac deposit" : "Deposit",
      subtitle: `${Number(d.fiat_amount).toLocaleString("en-CA")} ${d.fiat_currency}`,
      createdAt: d.created_at,
      status: d.status,
      direction: "in",
      amount: Number(d.token_amount),
      token: d.token,
      reference: d.reference_code,
      raw: d as Record<string, unknown>,
    });
  }

  for (const c of conversions.data ?? []) {
    items.push({
      id: `conversion_${c.id}`,
      kind: "conversion",
      category: "conversion",
      title: `${c.from_token} → ${c.to_token}`,
      subtitle: `Rate ${Number(c.conversion_rate)}`,
      createdAt: c.created_at,
      status: c.status,
      direction: "neutral",
      amount: Number(c.from_amount),
      token: c.from_token,
      secondary: `+${Number(c.to_amount).toLocaleString("en-CA")} ${c.to_token}`,
      reference: c.id,
      raw: c as Record<string, unknown>,
    });
  }

  for (const o of orders.data ?? []) {
    const merchant =
      (o as { merchants?: { business_name?: string } }).merchants?.business_name ?? "Merchant";
    items.push({
      id: `order_${o.id}`,
      kind: "order",
      category: "payment",
      title: "Marketplace purchase",
      subtitle: merchant,
      merchant,
      createdAt: o.created_at,
      status: o.status,
      direction: "out",
      amount: Number(o.total_cct),
      // The orders table has no token column; checkout enforces CCT for
      // Canadian merchants and CCPT for authorized Cuban merchants.
      token:
        (o as { merchants?: { country?: string } }).merchants?.country === "CU" ? "CCPT" : "CCT",
      reference: o.id,
      raw: o as Record<string, unknown>,
    });
  }

  for (const r of refunds.data ?? []) {
    items.push({
      id: `refund_${r.id}`,
      kind: "refund",
      category: "refund",
      title: "Refund",
      subtitle: r.reason ?? "Refund request",
      createdAt: r.created_at,
      status: r.status,
      direction: "in",
      amount: Number(r.amount),
      token: r.token_symbol,
      reference: r.id,
      raw: r as Record<string, unknown>,
    });
  }

  for (const s of solana.data ?? []) {
    items.push({
      id: `solana_${s.id}`,
      kind: "solana",
      category: "payment",
      title: "Wallet payment",
      subtitle: `Solana ${s.network}`,
      createdAt: s.created_at,
      status: s.status,
      direction: "out",
      amount: Number(s.amount),
      token: s.token_symbol,
      reference: s.id,
      raw: s as Record<string, unknown>,
    });
  }

  return items.sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
}

export async function fetchActivityItem(
  userId: string,
  compositeId: string,
): Promise<ActivityItem | null> {
  const match =
    /^(deposit|conversion|order|refund|solana)_([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i.exec(
      compositeId,
    );
  if (!match) return null;
  const [, kind, id] = match;
  const matches = await fetchActivity(userId, {}, { kind: kind as ActivityItem["kind"], id });
  return matches.find((item) => item.id.toLowerCase() === compositeId.toLowerCase()) ?? null;
}
