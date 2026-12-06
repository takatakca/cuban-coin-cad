# MCP — Read-Only Integration

> **Status:** Read-only. No write tools until after the pilot completes and a security review is signed off.

## Endpoint

- Path: `/mcp` (mounted by the `@lovable.dev/mcp-js` Vite plugin)
- Transport: MCP Streamable HTTP (spec 2025-06-18)
- Auth: none — the server exposes only public, non-sensitive read tools
- Discovery: `GET /.well-known/oauth-protected-resource` is served automatically but currently unused (no OAuth resource server is configured)

Full URL once the app is published:

```
https://<your-published-host>/mcp
```

## Available tools

### 1. `list_marketplace_listings`
- **Description:** List active public marketplace listings, optionally filtered by category or title search.
- **Read/write:** read-only, idempotent, closed-world.
- **Inputs:**
  - `category` (optional, one of `Food`, `Services`, `Travel`, `Retail`, `Experiences`) — same classification as `/marketplace` (derived from the merchant's `business_type`)
  - `search` (string, optional) — case-insensitive title match
  - `limit` (integer 1–50, default 20)
- **Returns:** array of listings with `id`, `title`, `description`, `price_cct`, `category`, `status` (always `active`), `merchant`, `country`, `city`, `created_at`.
- **Data source:** `products` (active) joined to `merchants` (approved) — the same public rows any anonymous visitor sees on `/marketplace`. Before 2026-12-05 the tool queried a nonexistent `marketplace_listings` table and always failed (found by the PostgreSQL harness — Taktak).

### 2. `get_platform_status`
- **Description:** Returns high-level platform status flags (pilot mode, public signup, pilot capability toggles).
- **Read/write:** read-only, idempotent, closed-world.
- **Inputs:** none.
- **Returns:** flat object of key → value pairs from `platform_settings`.
- **Data source:** `platform_settings` — public feature flags only. No secrets, no user data.

## Explicitly NOT exposed

The MCP server MUST NOT expose any of the following until after the pilot and a security review:

- User accounts, profiles, roles, sessions, or auth tokens
- KYC cases, documents, or verification history
- Deposits, withdrawals, wallet balances, or ledger entries
- Orders, refunds, disputes, settlements, or merchant payouts
- Compliance flags, fraud events, admin audit logs
- Any write / mutation tool (create/update/delete)
- Any tool that spends credits, moves funds, or contacts third parties
- Solana signing / transaction submission
- Admin actions of any kind

If a tool needs any of the above, it belongs in `createServerFn` behind `requireSupabaseAuth` and role checks — not in `src/lib/mcp/tools/`.

## Adding new tools

1. Confirm the data is either public or the tool has no path to private data.
2. Add a file under `src/lib/mcp/tools/` using `defineTool` with `annotations.readOnlyHint = true`.
3. Register it in `src/lib/mcp/index.ts`.
4. Re-run the MCP manifest extractor.
5. Update this document and the Admin → MCP panel.

## Go / no-go for write tools

Do not enable any write-capable MCP tool until all of the following are true:

- Pilot completion report signed off (see `docs/PILOT_COMPLETION_REPORT_TEMPLATE.md`)
- External security review completed, no unresolved high-severity findings
- Per-user OAuth 2.1 auth wired on the MCP server (Supabase authorization server + consent route)
- Rate limiting and audit logging for MCP tool invocations in place
- Legal + compliance sign-off recorded in the launch checklist
