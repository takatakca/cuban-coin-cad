export type Token = "CCT" | "CCPT";

export function formatToken(amount: number | string | null | undefined, token?: string) {
  const n = Number(amount ?? 0);
  const s = n.toLocaleString("en-CA", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return token ? `${s} ${token}` : s;
}

export function formatFiat(amount: number | string | null | undefined, currency = "CAD") {
  const n = Number(amount ?? 0);
  return `${n.toLocaleString("en-CA", { style: "currency", currency })}`;
}

export function formatDateTime(value: string | null | undefined) {
  if (!value) return "—";
  return new Date(value).toLocaleString("en-CA", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function greeting(date = new Date()) {
  const h = date.getHours();
  if (h < 12) return "Good morning";
  if (h < 18) return "Good afternoon";
  return "Good evening";
}

/** Convert raw backend errors into human, non-technical copy. */
const TECHNICAL =
  /(postgres|supabase|rpc|sql|jwt|pgrst|violates|constraint|relation|column|policy|permission denied|duplicate key|stack)/i;

export function humanError(
  error: unknown,
  fallback = "Something went wrong. Nothing has changed on your account.",
): string {
  const raw = typeof error === "string" ? error : ((error as { message?: string })?.message ?? "");
  if (!raw) return fallback;
  if (TECHNICAL.test(raw) || raw.length > 160) return fallback;
  return raw;
}

export function shortRef(id: string | null | undefined, prefix = "CCT") {
  if (!id) return "—";
  return `${prefix}-${id.replace(/-/g, "").slice(0, 10).toUpperCase()}`;
}
