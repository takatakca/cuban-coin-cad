# Security Audit — RC1

This audit covers the privileged flows of Canada Coin Token and the
mitigations in place at the RC1 cut. Not legal advice; an external review is
still required before launch.

## Trust model

- The browser is **untrusted**. Every write that affects money, identity, or
  privilege goes through a SECURITY DEFINER RPC or a signed server route.
- Service-role keys live only in server bindings; the publishable key alone
  cannot bypass RLS.
- `attachSupabaseAuth` middleware attaches a verified bearer token to every
  server function call.

## Flow-by-flow review

### Wallet verification (Phantom / Solana)
- `solana_wallet_links` row created client-side with `verified = false`.
- Server function issues a single-use nonce stored server-side.
- Verification handler re-derives the message, calls `nacl` signature verify
  with the supplied wallet pubkey, then sets `verified = true` and clears
  the nonce. Reuse of an old nonce fails.

### OTP (Twilio Verify)
- Server function only; account SID/auth token never leave the server.
- One verify attempt per code; rate limited by Twilio Verify.
- `profiles.phone_verified` is flipped only by the server function on a
  successful Twilio response.

### Deposit confirmation
- Customer creates a `fiat_deposits` row with their own `user_id` (RLS).
- Admin `confirm_fiat_deposit` RPC checks role, marks status, credits the
  wallet via ledger insert, writes audit log.
- Webhook ingestion (`ingest_payment_webhook`) requires provider HMAC
  signature verification at the route boundary before touching the RPC.
- Auto-confirm is gated by `app_settings.auto_confirm_matched_deposits`
  (default false) and a configurable maximum amount.

### Refund approval
- `approve_refund` RPC is admin-only, debits merchant balance, credits
  customer wallet, and writes audit + notification rows in one transaction.

### Settlement approval
- `request_settlement` moves merchant funds from `available` to `held`.
- `admin_approve_settlement` requires admin role; the eventual payout is
  marked by `admin_mark_settlement_paid` after off-platform execution.
- High-risk merchants and disallowed destinations are blocked at request
  time.

### Compliance actions
- All compliance flag transitions and risk-level changes are admin-only and
  audit-logged.

### Solana Pay confirmation
- Each payment request gets a unique `reference_key`.
- Confirmation requires the on-chain signature; the admin action records
  the signature on the `solana_payment_requests` row, and a unique index
  prevents replay of the same signature against a different request.

### Webhook processing
- `/api/webhooks/payments/:provider` now verifies HMAC-SHA256 over the
  timestamp and raw body, enforces a five-minute clock window and checks
  strict event fields **before** invoking `ingest_payment_webhook`.
- The endpoint accepts only events normalized and signed by an approved
  adapter; it cannot verify a PSP's native signature on its own.
- The new replay-protection migration creates unique indexes for provider
  event IDs and deposit credits. **The migration must be applied to the real
  database before enabling any live payment adapter.**
- Verified events are stored in `payment_webhook_events`; untrusted payloads
  never reach the service-role RPC.
- Provider must exist in `payment_providers` with `active` status.

## Secrets posture

- `SUPABASE_SERVICE_ROLE_KEY`, `TWILIO_AUTH_TOKEN`, webhook signing secrets,
  `SOLANA_TREASURY_PUBLIC_KEY` are server-only.
- `VITE_*` values are publishable.
- No secret is logged. `admin_audit_logs.details` never stores keys.

## Findings & status

| Finding | Severity | Status |
| --- | --- | --- |
| Auto-confirm of matched deposits could lead to over-credit | High | HTTP signature gate and replay-protection migration committed; database migration application and live verification pending |
| Solana mainnet toggle | Critical | Mitigated: `is_dangerous` flag + double-confirm prompt |
| Public trading toggle | Critical | Mitigated: same as above |
| Admin actions without audit trail | High | Mitigated: every admin RPC writes `admin_audit_logs` |
| Service role key exposure | Critical | Verified: only imported from `client.server.ts` server-side |

## Outstanding

- [ ] External pen test
- [ ] Provider-specific signature verification reviewed per provider
- [ ] Rate limiting on `/buy` deposit creation (currently relies on
      `user_limits` row updates)
