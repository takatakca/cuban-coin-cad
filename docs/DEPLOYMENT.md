# Deployment Guide — Canada Coin Token

Production deployment runs on Lovable Cloud (managed Supabase + Cloudflare
Workers via TanStack Start). This guide is for shipping RC1 to an internal
pilot. **Do not enable mainnet or public trading.**

## 1. Pre-flight

- [ ] All Phase 1–10 migrations applied (see `supabase/migrations/`).
- [ ] `docs/ENVIRONMENT_SETUP.md` variables present in the target
      environment.
- [ ] `docs/PRODUCTION_READINESS.md` checklist completed.
- [ ] Legal sign-off recorded in `launch_checklist`.
- [ ] Backups verified (`docs/BACKUP_RECOVERY.md`).

## 2. Build

The Lovable build pipeline runs automatically on publish. There is no
manual `npm run build` step. Frontend changes go live when you click
**Publish → Update**. Backend changes (server functions, migrations) deploy
immediately when merged into the project.

## 3. Database migration order

Migrations under `supabase/migrations/` are timestamp-ordered. Apply in
order; never edit a migration that has already been applied to production.
For schema changes, always add a new migration via the migration tool.

## 4. RLS verification (post-deploy)

Run as a freshly-signed-in non-admin user and confirm:

- `select * from admin_audit_logs` → 0 rows.
- `select * from merchants` → only `approved` rows + own row.
- `select * from fiat_deposits` → only own rows.
- `select * from user_roles` → only own roles.

As admin, confirm: every operational table is reachable; SECURITY DEFINER
RPCs require admin role.

## 5. Webhook setup

For each enabled payment provider:

1. Add the provider in `/admin → Settings → Payment providers` (or via
   migration seed).
2. In the provider dashboard, set webhook URL to
   `https://project--<id>.lovable.app/api/webhooks/payments/<provider_name>`.
3. Paste the signing secret into `payment_providers.config.webhook_secret`
   (or set as `<PROVIDER>_WEBHOOK_SECRET` server env).
4. Trigger a test event; verify a row appears in
   `payment_webhook_events`.

## 6. Twilio setup

1. Create a Verify service in the Twilio console.
2. Add SID/auth/Verify-SID env vars.
3. From `/verify-phone` send a code to a real Canadian number.
4. Confirm `profiles.phone_verified = true` after entering the code.

## 7. Solana devnet setup

1. Generate a treasury keypair: `solana-keygen new --outfile treasury.json`.
2. Set `SOLANA_TREASURY_PUBLIC_KEY` to the public key.
3. Airdrop devnet SOL to the treasury for transaction fees.
4. In `/admin → Solana`, add devnet mint addresses for CCT/CCPT (created
   via `spl-token create-token` against devnet).
5. Verify the Solana tab shows devnet warnings and no mainnet actions.

## 8. Backup process

See `docs/BACKUP_RECOVERY.md`. Daily backups must be enabled before the
pilot starts.

## 9. Rollback

- **Frontend**: revert via Lovable history → Publish.
- **Backend (data)**: restore the most recent backup. Migrations are
  forward-only; do not attempt to "down-migrate" — create a corrective
  migration instead.
- **Server functions**: revert the source file and republish.

## 10. Post-deploy smoke test

Run the acceptance tests in `docs/RC1_REPORT.md` section "Acceptance
tests". Record results in `incident_reports` if anything fails.
