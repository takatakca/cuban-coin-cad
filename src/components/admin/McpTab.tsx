import { useEffect, useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AlertTriangle, CheckCircle2, Copy, ShieldAlert } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";

const TOOLS = [
  {
    name: "list_marketplace_listings",
    title: "List marketplace listings",
    readonly: true,
    description:
      "List active public marketplace listings, optionally filtered by category or title search. Backed by marketplace_listings where status = 'active' — the same rows any anonymous visitor sees on /marketplace.",
    inputs: "category? (string), search? (string), limit? (1-50, default 20)",
  },
  {
    name: "get_platform_status",
    title: "Get platform status",
    readonly: true,
    description:
      "Returns high-level pilot / feature flags from platform_settings. Public flags only — no secrets, no user data.",
    inputs: "none",
  },
];

const NOT_EXPOSED = [
  "User accounts, profiles, sessions",
  "KYC cases and documents",
  "Deposits, wallet balances, ledger entries",
  "Orders, refunds, disputes, settlements",
  "Compliance flags, fraud events, admin audit logs",
  "Any write / mutation tool",
  "Solana signing or transaction submission",
];

const sb = supabase as any;

export function McpTab() {
  const [origin, setOrigin] = useState<string>("");
  const [logs, setLogs] = useState<any[] | null>(null);
  const [logsAvailable, setLogsAvailable] = useState<boolean>(true);

  useEffect(() => {
    if (typeof window !== "undefined") setOrigin(window.location.origin);
  }, []);

  useEffect(() => {
    (async () => {
      // Optional table — surface last 20 rows if it exists.
      const { data, error } = await sb
        .from("mcp_access_logs")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(20);
      if (error) {
        setLogsAvailable(false);
        setLogs(null);
        return;
      }
      setLogsAvailable(true);
      setLogs(data ?? []);
    })();
  }, []);

  const endpoint = useMemo(() => (origin ? `${origin}/mcp` : "/mcp"), [origin]);

  function copy(text: string) {
    navigator.clipboard.writeText(text);
    toast.success("Copied");
  }

  return (
    <div className="space-y-4">
      <Card className="p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-lg font-semibold text-secondary">MCP integration</h3>
              <Badge variant="default" className="gap-1">
                <CheckCircle2 className="h-3 w-3" /> Enabled
              </Badge>
              <Badge variant="outline">Read-only</Badge>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              Model Context Protocol server exposing public read-only tools to external AI clients.
            </p>
          </div>
        </div>

        <div className="mt-4 rounded-md border border-border bg-muted/40 p-3">
          <div className="text-xs font-semibold text-muted-foreground">Endpoint</div>
          <div className="mt-1 flex items-center justify-between gap-2">
            <code className="truncate font-mono text-sm">{endpoint}</code>
            <Button size="sm" variant="outline" onClick={() => copy(endpoint)}>
              <Copy className="mr-1 h-3 w-3" />
              Copy
            </Button>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            Available to MCP clients once the app is published. No authentication is required — only
            public data is exposed.
          </p>
        </div>

        <div className="mt-4 flex items-start gap-2 rounded-md border border-amber-500/40 bg-amber-500/10 p-3">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <div className="text-sm">
            <div className="font-semibold text-amber-700 dark:text-amber-400">
              Read-only during pilot
            </div>
            <p className="mt-1 text-muted-foreground">
              No write tools, no private data, no admin actions. Do not enable write-capable MCP
              tools until the pilot completion report is signed off and an external security review
              has cleared the platform.
            </p>
          </div>
        </div>
      </Card>

      <Card className="p-6">
        <h3 className="text-lg font-semibold text-secondary">Available tools</h3>
        <div className="mt-3 space-y-3">
          {TOOLS.map((t) => (
            <div key={t.name} className="rounded-md border border-border p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <code className="font-mono text-sm">{t.name}</code>
                  <Badge variant="outline">Read-only</Badge>
                </div>
                <span className="text-xs text-muted-foreground">{t.title}</span>
              </div>
              <p className="mt-2 text-sm text-muted-foreground">{t.description}</p>
              <div className="mt-2 text-xs">
                <span className="font-semibold text-muted-foreground">Inputs: </span>
                <code className="font-mono">{t.inputs}</code>
              </div>
            </div>
          ))}
        </div>
      </Card>

      <Card className="p-6">
        <div className="flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 text-destructive" />
          <h3 className="text-lg font-semibold text-secondary">Not exposed via MCP</h3>
        </div>
        <ul className="mt-3 grid gap-1 text-sm text-muted-foreground md:grid-cols-2">
          {NOT_EXPOSED.map((row) => (
            <li key={row} className="flex items-start gap-2">
              <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-destructive" />
              {row}
            </li>
          ))}
        </ul>
      </Card>

      <Card className="p-6">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-secondary">Recent MCP access</h3>
          <span className="text-xs text-muted-foreground">Last 20</span>
        </div>
        {!logsAvailable ? (
          <p className="mt-3 text-sm text-muted-foreground">
            No <code className="font-mono">mcp_access_logs</code> table is configured yet. Access
            logging can be added in a later phase — the current MCP server is stateless and does not
            persist tool calls.
          </p>
        ) : logs && logs.length > 0 ? (
          <div className="mt-3 space-y-2">
            {logs.map((row) => (
              <div key={row.id} className="rounded-md border border-border p-2 text-xs">
                <div className="flex items-center justify-between">
                  <code className="font-mono">{row.tool_name ?? row.event ?? "mcp"}</code>
                  <span className="text-muted-foreground">
                    {row.created_at ? new Date(row.created_at).toLocaleString() : ""}
                  </span>
                </div>
                {row.client_id && (
                  <div className="mt-1 text-muted-foreground">client: {row.client_id}</div>
                )}
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-3 text-sm text-muted-foreground">No MCP access recorded yet.</p>
        )}
      </Card>
    </div>
  );
}
