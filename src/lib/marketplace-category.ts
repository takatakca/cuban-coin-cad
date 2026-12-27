// Single source for the public marketplace category derived from a merchant's
// business_type. Used by /marketplace and the read-only MCP listing tool so
// both surfaces classify listings identically.
export const MARKETPLACE_CATEGORIES = [
  "All",
  "Food",
  "Services",
  "Travel",
  "Retail",
  "Experiences",
] as const;

export type MarketplaceCategory = (typeof MARKETPLACE_CATEGORIES)[number];

export function categoryOf(type: string | null): Exclude<MarketplaceCategory, "All"> {
  const t = (type ?? "").toLowerCase();
  if (/food|restaurant|grocer|cafe|bakery/.test(t)) return "Food";
  if (/travel|tour|transport|taxi/.test(t)) return "Travel";
  if (/experience|event|culture/.test(t)) return "Experiences";
  if (/retail|shop|store|market/.test(t)) return "Retail";
  return "Services";
}
