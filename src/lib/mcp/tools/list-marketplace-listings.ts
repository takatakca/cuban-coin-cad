import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";

export default defineTool({
  name: "list_marketplace_listings",
  title: "List marketplace listings",
  description: "List active public marketplace listings on Canada Coin Token, optionally filtered by category or search text.",
  inputSchema: {
    category: z.string().optional().describe("Optional category slug to filter by."),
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
    let q = supabase
      .from("marketplace_listings")
      .select("id,title,description,price_cct,category,status,created_at")
      .eq("status", "active")
      .order("created_at", { ascending: false })
      .limit(limit);
    if (category) q = q.eq("category", category);
    if (search) q = q.ilike("title", `%${search}%`);
    const { data, error } = await q;
    if (error) {
      return { content: [{ type: "text", text: error.message }], isError: true };
    }
    return {
      content: [{ type: "text", text: JSON.stringify(data ?? [], null, 2) }],
      structuredContent: { listings: data ?? [] },
    };
  },
});
