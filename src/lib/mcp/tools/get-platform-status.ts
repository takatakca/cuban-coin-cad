import { defineTool } from "@lovable.dev/mcp-js";
import { z } from "zod";

export default defineTool({
  name: "get_platform_status",
  title: "Get platform status",
  description: "Returns high-level Canada Coin Token platform status: pilot mode, public signup, and pilot capability flags.",
  inputSchema: {},
  annotations: { readOnlyHint: true, idempotentHint: true, openWorldHint: false },
  handler: async () => {
    const { createClient } = await import("@supabase/supabase-js");
    const url = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_PUBLISHABLE_KEY;
    if (!url || !key) {
      return { content: [{ type: "text", text: "Backend not configured." }], isError: true };
    }
    const supabase = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data, error } = await supabase
      .from("platform_settings")
      .select("key,value");
    if (error) {
      return { content: [{ type: "text", text: error.message }], isError: true };
    }
    const settings: Record<string, unknown> = {};
    (data ?? []).forEach((r: any) => { settings[r.key] = r.value; });
    return {
      content: [{ type: "text", text: JSON.stringify(settings, null, 2) }],
      structuredContent: { settings },
    };
  },
});
