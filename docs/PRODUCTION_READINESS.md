# Production Readiness Checklist — Canada Coin Token

This document is an operational checklist for moving Canada Coin Token from
preview to production. It is **not legal advice**. Sign-off from qualified
counsel, FINTRAC-aware compliance staff, and your PSP is required before
launch.

## Required environment variables

Backend (server-only Worker or verified Node hosting environment):

- `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
- `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_VERIFY_SERVICE_SID`
- `SOLANA_TREASURY_PUBLIC_KEY` (devnet)
- `PAYMENT_WEBHOOK_SECRET_<PROVIDER>` (32+ characters, server-only) for CCT canonical adapter after native PSP verification

Frontend (publishable):

- `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`

## Supabase / RLS verification

- [ ] Every public table has RLS enabled
- [ ] Every public table has explicit GRANTs to `authenticated` / `service_role`
- [ ] No SECURITY DEFINER function callable by `anon` unintentionally
- [ ] `user_roles` writes restricted to admins
- [ ] `merchant_balances`, `settlement_requests` scoped to merchant owner + admin
- [ ] `admin_audit_logs` immutable (no UPDATE / DELETE policies)

## Twilio verification

- [ ] Verify service SID active
- [ ] Test OTP send/verify against a real Canadian number
- [ ] Rate limits configured

## Payment webhook testing

- [ ] Apply both new October 2026 finance migrations (replay protection and deposit quote integrity) after reconciling any historic duplicates
- [ ] Register approved provider in `payment_providers` with `active` status
- [ ] Verify upstream PSP native signature in trusted adapter, then POST canonical timestamp/HMAC-signed test to `/api/webhooks/payments/:provider`
- [ ] Reject missing/expired/invalid HMAC; reject missing or duplicated event ID
- [ ] Confirm manual Interac deposits still require administrative confirmation
- [ ] Confirm matched-by-reference path
- [ ] Confirm amount-mismatch fraud event
- [ ] Confirm `auto_confirm_matched_deposits` defaults to `false`

## End-to-end tests

- [ ] User signup → KYC → phone verify
- [ ] Interac deposit → upload proof → admin confirm → wallet credited
- [ ] Marketplace purchase (CCT) → order paid → merchant balance increases
- [ ] CCT → CCPT conversion (idempotent)
- [ ] Cuban merchant checkout requires CCPT, Canadian checkout CCT; verify against server-side purchase RPC (not UI only)
- [ ] Fail closed on elevated transaction risk until server-verified MFA step-up exists
- [ ] Refund request → admin approve → wallet credited
- [ ] Dispute open → merchant respond → admin resolve
- [ ] Settlement request → admin approve → mark paid
- [ ] CSV exports written to `report_exports`
- [ ] Solana devnet: Phantom connect, sign nonce, Solana Pay QR

## Backup / export

- [ ] Database backups enabled and tested for restore
- [ ] Compliance CSV exports tested for every report type
- [ ] Off-site secure storage for compliance artifacts

## Legal review checklist

- [ ] Terms, Privacy, Risk Disclosure, Acceptable Use, Merchant Agreement, Compliance, Fees reviewed by counsel
- [ ] FINTRAC / MSB classification opinion obtained
- [ ] Cuba pathway opinion obtained (sanctions, OFAC, Canadian sanctions)
- [ ] PSP contract permits closed-loop token model
- [ ] Sanctions screening provider contracted

## What MUST NOT be enabled before approval

- ❌ `mainnet_enabled` — Solana mainnet
- ❌ `public_trading_enabled` — peer-to-peer or exchange trading of CCT/CCPT
- ❌ Automatic Cuba cash-out
- ❌ Canada user cash-out
- ❌ `auto_confirm_matched_deposits` above a tested threshold

Verify all three are `false` in `platform_settings` before publishing.

## GitHub / Pilot rollout verification (2026-10-14)

- [x] GitHub Actions initial off-server build run completed successfully (run `38610321371`).
- [ ] Confirm newest main commit build status in GitHub Actions.
- [ ] Restore authorized Supabase project access. Database reads/migrations currently denied; **SQL migration files are not yet applied**.
- [ ] Configure Cloudflare pilot secrets, GitHub `cct-pilot` environment and both deliberate approval variables per `docs/GITHUB_DEPLOYMENT.md`.
- [ ] Independently confirm the live `canadatoken.ca` DNS/hosting and published commit. Do not repoint DNS based on a successful build.
- [ ] Independently inspect server-side RLS, signed RPC boundaries, legal approvals, gateway contracts, suspicious-activity controls and recovery backups before enabling live funds.
