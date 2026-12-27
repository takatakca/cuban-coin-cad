import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";
import { categoryOf } from "@/lib/marketplace-category";

// Reads exactly what an anonymous visitor sees on /marketplace: active
// products of approved merchants (RLS policy "anyone reads active products
// of approved merchants"). The former source table `marketplace_listings`
// does not exist in any migration, so this tool always returned an error
// (found by the PostgreSQL harness, 2026-12-05 — Taktak).
export default defineTool({
  name: "list_marketplace_listings",
  title: "List marketplace listings",
  description:
    "List active public marketplace listings on Canada Coin Token, optionally filtered by category or search text.",
  inputSchema: {
    category: z
      .enum(["Food", "Services", "Travel", "Retail", "Experiences"])
      .optional()
      .describe("Optional category (same classification as the /marketplace page)."),
    search: z.string().optional().describe("Optional case-insensitive search on listing title."),
    limit: z.number().int().min(1).max(50).default(20).describe("Max rows to return (1-50)."),
  },
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async ({ category, search, limit }) => {
    const { createClient } = await import("@supabase/supabase-js");
    const url = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_PUBLISHABLE_KEY;
    if (!url || !key) {
      return { content: [{ type: "text", text: "Backend not configured." }], isError: true };
    }
    const supabase = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    // Category is derived from the merchant's business_type, so filter after
    // the query; fetch the public maximum to keep the result set complete.
    let q = supabase
      .from("products")
      .select(
        "id,title,description,price_cct,created_at,merchants!inner(business_name,country,city,business_type,status)",
      )
      .eq("active", true)
      .eq("merchants.status", "approved")
      .order("created_at", { ascending: false })
      .limit(category ? 200 : limit);
    if (search) q = q.ilike("title", `%${search}%`);
    const { data, error } = await q;
    if (error) {
      return { content: [{ type: "text", text: error.message }], isError: true };
    }
    type Row = {
      id: string;
      title: string;
      description: string | null;
      price_cct: number | string;
      created_at: string;
      merchants: {
        business_name: string;
        country: string;
        city: string | null;
        business_type: string | null;
      };
    };
    const listings = ((data as unknown as Row[]) ?? [])
      .map((p) => ({
        id: p.id,
        title: p.title,
        description: p.description,
        price_cct: p.price_cct,
        category: categoryOf(p.merchants.business_type),
        status: "active" as const,
        merchant: p.merchants.business_name,
        country: p.merchants.country,
        city: p.merchants.city,
        created_at: p.created_at,
      }))
      .filter((l) => !category || l.category === category)
      .slice(0, limit);
    return {
      content: [{ type: "text", text: JSON.stringify(listings, null, 2) }],
      structuredContent: { listings },
    };
  },
});
