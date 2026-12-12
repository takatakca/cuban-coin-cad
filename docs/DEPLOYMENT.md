## Autorité et cible courantes — 2026-12-12

Matt a donné à Taktak une autorité permanente pour fusionner les changements verts, déployer, migrer et configurer. L'ancien besoin d'un « oui par SHA » est donc supersédé pour ces opérations. Le job historique `deploy_pilot` Cloudflare reste néanmoins volontairement désactivé : la cible LIVE décidée est **Coolify/PostgreSQL option A**, et activer un Worker Cloudflare ne constituerait pas le déploiement demandé. La publication réelle attend un accès Coolify authentifié existant et, pour la base, B-02 (sauvegarde restaurable testée).

Paiement réel, code/OTP, signature et secret que Matt doit saisir restent hors autorité autonome. Aucune de ces valeurs ne doit être inventée ou stockée dans le dépôt.

## 2026-12-09 (Taktak)

`canadatoken.ca` est servi par **vps2 Coolify (209.145.49.63)**, pas par MochaHost (contrairement à O-18 du fichier Drive du 2026-11-04). Le retrait de la page trompeuse se fait donc dans Coolify vps2. Migration à appliquer en plus : `20261209090000_order_fulfillment_timeline.sql` (sans effet financier). Aucun déploiement effectué.

## Constat LIVE — 2026-12-06 (Taktak)

`canadatoken.ca` (209.145.49.63, nginx) sert une ancienne page « FairTrade Crypto » hors dépôt ; `/api/health` = 404. Une page d'attente conforme est prête dans `deploy/holding-page/` (procédure et vérification dans son README). Ne rien publier sans l'accord de Matt.

## Marketplace fulfillment transparency — 2026-12-06

Migration `20261206100000_merchant_fulfillment_profiles.sql` adds an owner-maintained, public-read-only-for-approved-merchants fulfillment profile. It is included in the disposable PostgreSQL migration harness and must pass the exact PR SHA CI and role test T9 before review. It is **not applied to the live database**. After B-01/B-02 are resolved, include it in the controlled backup/migration plan; verify owner-only write and public approved-merchant read policies against the actual Coolify database before deployment.

## Verrouillage des déploiements — 2026-12-06

**Aucun déploiement automatique n'est autorisé**. Le travail CI (compilation, tests HMAC, PostgreSQL 16 jetable) peut être exécuté, mais il ne prouve pas l'état LIVE. Le job `deploy_pilot` garde ses instructions historiques uniquement pour documentation : sa condition commence par `false &&`, et ne peut pas être activé avec les seules variables persistantes. Une activation future nécessitera l'**oui explicite de Matt pour le commit et la cible spécifiques**, un mécanisme vérifiable d'approbation par opération, la destination PostgreSQL/Coolify confirmée, et les validations PSP/juridiques. La branche `main` et `canadatoken.ca` ne doivent pas être publiées en conséquence d'un push ordinaire. Aucun achat, email, transfert bancaire, règlement, mutation de la base réelle ou déploiement n'a été effectué pendant cette étape.

---

## Banc PostgreSQL auto-hébergé — 2026-12-05 (Taktak, PR #1)

Avant toute bascule vers Coolify, `scripts/postgres-selfhosted/apply-migrations.sh` doit passer sur une base **jetable** (il refuse les autres). Il tourne en CI (`postgres_harness`) et le pilote en dépend. La base Coolify doit satisfaire les exigences C-01…C-06 de `docs/POSTGRES_COOLIFY_MIGRATION.md` (rôles, schéma `auth`, `search_path` avec `extensions`, pas de privilèges par défaut larges, passerelle qui pose `request.jwt.claims`, sauvegarde testée). Aucun déploiement effectué.

## Owner-directed deployment target update — 2026-12-05

The current deployment target is **self-hosted PostgreSQL on Coolify**. MongoDB is prohibited. This owner instruction supersedes historical suggestions in this guide that assumed Supabase-hosted database services or Cloudflare as the production destination. The repository has NOT yet been migrated: source still contains Supabase client integration and the checked-in workflow targets Cloudflare Workers. Treat this as a blocking architecture gap.

Before deployment: confirm the existing Coolify PostgreSQL service and database with the owner; verify backup and restore; inventory auth/RLS/RPC/storage dependencies; implement the approved PostgreSQL-backed server/auth adapter; port and review migrations without losing ledger/audit history; run exact-HEAD CI, authenticated/anonymous role tests, financial preflight and ledger reconciliation. Do not point the app at an unrelated database, create a paid resource, run old migrations against an unverified target, or switch production DNS. Payment/provider/legal approval remains mandatory. No production deploy was verified on 2026-12-05.

# Deployment Guide — Canada Coin Token

Source control is GitHub. The current TanStack Start/Vite configuration
targets Cloudflare Workers; **the live hosting account and DNS routing have
not been verified**. Do not assume that the website is synchronized with GitHub.
This guide prepares an internal pilot, not a public financial launch.
**Do not enable mainnet, public trading or automated redemption.**

## 1. Pre-flight

- [ ] Existing migrations AND October 2026 finance-security migrations applied in timestamp order (see `supabase/migrations/`).
- [ ] `docs/ENVIRONMENT_SETUP.md` variables present in the target
      environment.
- [ ] `docs/PRODUCTION_READINESS.md` checklist completed.
- [ ] Legal sign-off recorded in `launch_checklist`.
- [ ] Backups verified (`docs/BACKUP_RECOVERY.md`).

## 2. Build

Build off-server (GitHub Actions, or a developer workstation):

```sh
bun install --frozen-lockfile
node --test tests/security-contracts.test.mjs tests/sql-migration-syntax.test.mjs
bun test tests/payment-signature.test.ts
VITE_CCT_RELEASE_SHA=$(git rev-parse HEAD) bun run build
```

The MochaHost shared account must not run the build. GitHub pushes are not
proof of production deployment: only a configured provider-specific deploy job
followed by health checks can establish that. See `GITHUB_DEPLOYMENT.md`.

## 3. Database migration order

Migrations under `supabase/migrations/` are timestamp-ordered. Apply in
order; never edit a migration that has already been applied to production.
For schema changes, always add a new migration via the migration tool.

**Critical new migration sequence, committed but not confirmed applied:**

1. `20261014180000_payment_webhook_replay_protection.sql` — duplicate
   event and deposit-credit uniqueness. Reconcile existing duplicates first.
2. `20261014181000_enforce_deposit_quote.sql` — server database validation
   of customer fiat/CCT quotes.
3. `20261014183000_harden_marketplace_checkout.sql` — merchant-country token
   enforcement, KYC/risk and role restrictions inside checkout RPC.
4. `20261014184000_secure_payment_ingest_permissions.sql` — disallow direct
   client invocation of the privileged webhook RPC and public access to
   payment provider configuration JSON.
5. `20261014185000_harden_cct_conversion.sql` — server-side
   KYC/risk gates and serialized same-key CCT→CCPT idempotency.
6. `20261014190000_harden_settlement_reservations.sql` — atomic settlement
   reserve/release checks; no negative administrative holds, no paid-state
   review replay, unique external payout references. Review historical
   payout-reference duplicates before applying.
7. `20261014191000_harden_refund_accounting.sql` — restrict refund
   INSERT/UPDATE column privileges, enforce original order/token matching,
   require sufficient merchant balances before customer credit, and reject
   duplicate/refunded orders. Preserve ledger evidence.
8. `20261014192000_harden_refund_request_idempotency.sql` — serialize
   concurrent refund requests per original order, enforce verified debit
   token and one active/completed refund per order. Reconcile any existing
   duplicates before deploying.
9. `20261014194000_financial_client_write_boundary.sql` — repair the
   prior SECURITY DEFINER guard that mistook `current_user` for a
   browser identity, revoke direct balance/ledger/order/deposit edits,
   protect merchant country/status/risk fields, and restrict Twilio
   `mark_phone_verified` RPC to the service role.
10. `20261014195000_debit_paid_merchant_settlements.sql` — debit the
    merchant's token wallet, store one linked ledger entry per external
    payout, and fail if older paid settlements lack debit evidence.
11. `20261014200000_lock_unverified_solana_confirmation.sql` — restrict
    Solana wallet verification and transaction journals to the trusted
    server; block manual signatures from marking an order paid.

**Do not skip migrations 4 and 9:** without migration 4 the previous SECURITY DEFINER
`ingest_payment_webhook` is potentially callable directly through Supabase
Data API, outside the signed server route. An Actions build does not apply
SQL migrations. The linked Supabase management session previously returned
permission denied; check project authorization and current migration state
before executing any DDL.

Do not run live deposits or enable webhook auto-confirm while any migration
is missing. Independently test malicious role, token, rate, refund, settlement and duplicate
replay attempts with the database's actual access policies.

## 4. Read-only financial database acceptance (after migration)

Run the version-controlled acceptance SQL **only against the verified CCT
project** with a read-capable privileged database role. This script does not
change balances or secrets; it returns a failing exit code on missing
finance RPC permissions, sensitive-column exposure, wrong pilot flags,
unauthorized customer order/wallet writes, Twilio verification bypass,
duplicate credits, indexes, ledger mismatch, unbacked refunds or merchant
reserved-funds shortfalls:

```sh
psql "$CCT_DATABASE_URL" -X -v ON_ERROR_STOP=1 -f scripts/finance-release-preflight.sql
psql "$CCT_DATABASE_URL" -X -v ON_ERROR_STOP=1 -f scripts/finance-ledger-reconciliation.sql
```

It is an additional gate, not the substitute for real authenticated/anon
Supabase Data API tests, concurrent payment attempts, accounting checks or
financial/legal sign-off. Do not run against an unrelated TAKATAK database.

## 5. RLS verification (post-deploy)

Run as a freshly-signed-in non-admin user and confirm:

- `select * from admin_audit_logs` → 0 rows.
- `select * from merchants` → only `approved` rows + own row.
- `select * from fiat_deposits` → only own rows.
- `select * from user_roles` → only own roles.

As admin, confirm: every operational table is reachable; SECURITY DEFINER
RPCs require admin role.

## 6. Webhook setup

**No live webhook until the HMAC adapter and replay-protection migration are
deployed.** `/api/webhooks/payments/:provider` uses a CCT-owned canonical
HMAC scheme. It does **not** accept Stripe, PayPal or banking-provider native
webhook signatures directly. Configure `PAYMENT_WEBHOOK_SECRET_<PROVIDER>`
(32+ characters) in server runtime. The adapter must verify the provider's
upstream signature and send the canonical signed event using
`x-cct-timestamp` and `x-cct-signature` (details in
`ENVIRONMENT_SETUP.md`). New events must contain a unique event ID,
`payment.confirmed`, a deposit reference and positive numeric amount.

`supabase/migrations/20261014180000_payment_webhook_replay_protection.sql`
enforces unique provider event IDs and unique deposit credits. Do not bypass
this migration. Keep automatic deposit confirmation disabled.

## 7. Twilio setup

1. Create a Verify service in the Twilio console.
2. Add SID/auth/Verify-SID env vars.
3. From `/verify-phone` send a code to a real Canadian number.
4. Confirm `profiles.phone_verified = true` after entering the code.

## 8. Solana devnet setup

**Payment confirmation is disabled until on-chain verification exists.**
The server refuses a network other than `devnet`, enforces the server-side
pilot toggle, and never generates a fake transaction signature or explorer
link. The admin UI no longer marks an order paid based on a pasted signature.
Pending sync records are NOT on-chain transfers. Re-enable confirmations only
after genuine Solana RPC validation of network, transaction, amount, mint,
recipient, reference and commitment, with repeat-event protection.


1. Generate a treasury keypair: `solana-keygen new --outfile treasury.json`.
2. Set `SOLANA_TREASURY_PUBLIC_KEY` to the public key.
3. Airdrop devnet SOL to the treasury for transaction fees.
4. In `/admin → Solana`, add devnet mint addresses for CCT/CCPT (created
   via `spl-token create-token` against devnet).
5. Verify the Solana tab shows devnet warnings and no mainnet actions.

## 9. Backup process

See `docs/BACKUP_RECOVERY.md`. Daily backups must be enabled before the
pilot starts.

## 10. Rollback

- **Frontend**: revert the faulty GitHub commit, rebuild and redeploy through the verified hosting pipeline.
- **Backend (data)**: restore the most recent backup. Migrations are
  forward-only; do not attempt to "down-migrate" — create a corrective
  migration instead.
- **Server functions**: revert the source file, rebuild and deploy the server worker/Node adapter; validate its runtime secrets.

## 11. Post-deploy smoke test

Run the acceptance tests in `docs/RC1_REPORT.md` section "Acceptance
tests", plus the SQL/RLS checks in `docs/TASK_QUEUE.md`. Verify the
actual Worker URL, public domain routing, and deployed commit SHA before
claiming release success. Record results in `incident_reports` if anything
fails. The GitHub pilot remains deliberately gated until approved.

## 12. Live version and liveness verification

After an **authorized** pilot deployment, query the actual Worker host:

```sh
curl -fsS -H 'Cache-Control: no-cache' https://YOUR-APPROVED-PILOT-HOST/api/health
```

The response returns `service: canada-coin-token`, `status: ok`, and
`release` (the `VITE_CCT_RELEASE_SHA` embedded in the build). Compare that
full SHA with the intended GitHub commit and inspect TLS/DNS/Cloudflare logs
before accepting the deployment. The response explicitly reports
`financial_database: not_checked` and `payment_providers: not_checked`;
those separate financial readiness gates require verified CCT Supabase
access, the read-only SQL preflight and real authenticated test transactions.
An unverified SHA is NOT proof of a successful rollout.

## GitHub hosted-runner incident (2026-10-14)

Actions run #79 (commit `f394dd78`) was green: 13 security contract
checks, 3 executable HMAC tests and build. Runs #80-#83 failed in
approximately 2–3 seconds with **zero steps** and no GitHub runner
assigned. Their job logs were not retrievable and showed `runner_name=""`.
No test or application build actually started in these runs. Check GitHub
Actions account policy/billing/quota, runner availability and service
incidents before interpreting these failures as source-code test failures.
Do not bypass CI. A complete new green run is required for the latest SHA.

Do not apply the finance migration or deploy the pilot just because the
last *older* run is green. CCT-specific Supabase access is not presently
available through the connected organization, and no live website release
SHA was verifiable from `canadatoken.ca/api/health`.

---

## Latest unapplied migration corrections and CI owner check

The following **existing, unapplied** files have additional safeguards.
They are not new migration numbers; the total remains 11:

- `20261014183000_harden_marketplace_checkout.sql`: abort on missing
  merchant wallet; no unbacked merchant available balance.
- `20261014184000_secure_payment_ingest_permissions.sql`: remove
  legacy SELECT-column grants before granting status/name only.
- `20261014185000_harden_cct_conversion.sql`: serialize all conversions
  per user, not merely per idempotency key, to enforce daily limits.
- `20261014190000_harden_settlement_reservations.sql`: prohibit Canadian
  bank-transfer cash-out.
- `scripts/finance-ledger-reconciliation.sql`: require balanced marketplace
  debit/credit journal pair per order and token.

CI execution is still **blocked before the runner starts**; source changes
have not received a recent production build. Run #117
(`38629867221`) failed with zero steps and empty runner assignment.
The GitHub account owner should examine billing/payment validity,
Actions quotas/budgets and Actions policy; GitHub's official billing
guide: https://docs.github.com/en/billing/concepts/product-billing/github-actions.
No additional automatic retry of identical infrastructure failures is a
substitute for correcting the owner account's billing/runner issue.
After resolution, rerun the complete security test and build workflow for
the latest `main` SHA. Then and ONLY after verified SQL permissions,
backups, reconciliation, PSP/regulatory approvals, attempt the gated pilot.

---

## 2026-10-15: PostgreSQL delimiter and settlement status gates

The still-unapplied `20261014190000_harden_settlement_reservations.sql`
contained `AS $` and `$;` for `admin_review_settlement`; these are not
valid PL/pgSQL dollar-quote delimiters. Both are corrected to `$$`.
The new `tests/sql-migration-syntax.test.mjs` checks all migration
files during the GitHub Actions build. Source inspection of all **32**
current migrations confirmed no remaining bare delimiters and an even
number of literal `$$` delimiters. This is a lint gate, **not** a substitute
for applying SQL to an approved PostgreSQL test database.

Merchant settlement request AND paid-state recording now fail closed unless
both `pilot_mode_enabled` and `pilot_settlements_enabled` are explicitly
true. Disabling pilot operations must not silently permit payouts.

The unapplied `20261014200000_lock_unverified_solana_confirmation.sql`
also prevents an administrator from resetting a confirmed/failed/expired
Solana payment to pending; only a still-pending request may be marked
failed/expired. The server validator and UI now enforce the same states.
No Solana confirmation is enabled and no actual network verifier exists.

The latest Actions job checked (`#136`, run `38793027648`) failed
**before any steps**, with no runner allocated. A successful full build
of this release is NOT verified; pilot remains skipped. The linked CCT
database remains inaccessible for applying/testing migrations.

---

## Cloudflare isolated pilot release SHA validation

A genuinely approved pilot deployment requires an additional GitHub
Actions repository variable:

`CCT_PILOT_URL=https://VERIFIED-CCT-WORKER.ACCOUNT.workers.dev`

Use the real Worker hostname shown in Cloudflare, not the placeholder.
The workflow rejects non-HTTPS or non-`workers.dev` hosts and URLs
containing credentials, paths, queries or fragments. After `wrangler
deploy`, it queries `/api/health` and requires the returned service
identity and complete `release` SHA to equal `github.sha` exactly.
Any mismatch fails the deploy job. The public domain and DNS are
left untouched. No actual pilot deployment or verification was carried
out in this session because Actions runners remained unavailable,
financial migrations were not applied and required approvals do not
exist in verified connector evidence.

---

## October 15: privileged fraud RPC / phone verification rollout (migration 12)

After the eleven earlier October finance/security migrations, **also apply**
`20261015200000_secure_fraud_and_notification_rpcs.sql` against the
**verified, authorized CCT database** only, after reviewing project history
and taking a safe backup. Existing GitHub history now contains **12**
October migrations total.

The latest file revokes default browser access to
`record_fraud_event(uuid,text,fraud_severity,text,text,jsonb)`. Prior
SECURITY DEFINER behavior could have allowed arbitrary user-targeted
compliance events. This revoke must not stop the existing trusted
service-role/server Twilio/Solana fraud logging and finance RPCs.
`create_notification` remains available for authenticated self-only
transfer-instruction info messages, but cannot send to arbitrary users
or create customer-originated authoritative success/danger alerts.

Required post-migration tests using **real JWT role contexts**:

- Anonymous/authenticated direct fraud RPC: permission denied.
- Service-role fraud event: successfully recorded and audited.
- Authenticated notification for another user or a fake "payment paid"
  success: permission denied; valid self "Transfer instructions ready"
  info: succeeds.
- Twilio Verify send+check with exact same user/phone: succeeds; OTP
  approval without matching recent send, after five failed attempts,
  or during an audit lookup failure: denied.
- Confirmation that legacy finance risk logging still works.
- Both read-only financial release scripts succeed.

Latest GitHub Actions runner failures occur before test/build; the
Oct 15 changes are not CI-proven, SQL-tested or deployed. Financial
processing must remain disabled until these controls and legal/PSP
requirements are verified.

---

## October 15: wallet nonce security (13th October migration)

After `20261015200000_secure_fraud_and_notification_rpcs.sql`, run
`20261015201000_solana_wallet_nonce_binding.sql` **only on the verified,
authorized existing CCT Supabase project**, after backup and schema review.

The new migration revokes untrusted direct writes on
`solana_wallet_links`, prevents callers from setting `verified=true`,
closes the old `mark_solana_wallet_verified(uuid,text)` RPC **including
service_role**, and grants `mark_solana_wallet_verified(uuid,text,text)`
only to the service role. The third argument must be the exact signed
nonce still associated with the user and wallet, issued in the last
10 minutes; PostgreSQL consumes it with an atomic conditional UPDATE.
Old signature replay and nonce rotation between verification and commit
must fail.

Mandatory JWT/DB acceptance:
- Direct authenticated UPDATE/INSERT of wallet link verified/nonce: deny.
- Correct fresh signature and same user/address: exactly one success.
- Same signed nonce replay, stale challenge, rotated nonce, wrong user
  or wrong address: deny; no success notification on failure.
- Unauthorized old two-argument RPC: deny for anon/authenticated/service.
- The server's trusted 3-argument service-role RPC: grant verified.
- Both finance preflight and ledger reconciliation: pass after applying
  all **13** October migrations.

The Node source assertions are not a substitute for these tests. No CCT
database was altered during this session, and no Cloudflare/production
deployment or signed Solana PAYMENT confirmation was performed.

---

## October 15 financial settlement evidence gates (migrations 14 and 15)

After all prior verified October migrations, in chronological order:

14. `20261015202000_disable_unverified_external_settlement_paid.sql`:
    revoke exposed `admin_mark_settlement_paid` EXECUTE for
    PUBLIC/anon/authenticated/service_role. A 6-character reference
    alone does not prove that an external settlement was paid.
15. `20261015203000_disable_unverified_manual_deposit_credit.sql`:
    revoke exposed `confirm_deposit` EXECUTE for the same API roles.
    Preserve review, rejection and reference-annotation via a safer
    `admin_set_deposit_recon`, reject manual `confirmed`/`matched`,
    and avoid a NULL notification title for reference-only edits.

Required **real SQL / JWT acceptance**: both paid-state RPCs deny callers
from every exposed API role (including service_role); admin
`needs_review`, `rejected` and reference-only notes still work;
reference-only notes do not issue a success notification; no client
writes deposit `status` directly; signed provider event confirmation
is not activated absent an approved native PSP verification adapter.

These two migrations bring the current pending October total to **15**.
Use the *existing exact CCT Supabase project only*, after independent
finance history reconciliation and backup. Running the SQL acceptance
scripts, successful GitHub CI and regulatory/PSP authorization remain
mandatory. Never activate mainnet, public trading or an unverified
credit/settlement button merely to demonstrate a complete dashboard.

---

### Manual event matching remains disabled

The October 15 20:30 migration also revokes
`admin_match_webhook_event(uuid,uuid)` from all exposed API roles.
A manually chosen webhook event ID/deposit ID does not prove that the
bank received the right amount or sender. The previous manual Match
button no longer exists. Read-only event review remains available.
Do not restore event matching until a native provider adapter verifies
the upstream webhook signature and reconciles reference, amount,
currency, sender, settlement status and replay protection. Verify
`has_function_privilege` is false for anon, authenticated and
service_role in `scripts/finance-release-preflight.sql`.

---

## 2026-10-16 migration 16 — eliminate unsafe custom-GUC privileges

Append in migration timestamp order AFTER the fifteen previously
documented October security migrations:

`20261016150000_remove_untrusted_guard_guc.sql`

This replaces `public.guard_bypass()`, the merchant protected-fields
trigger and the merchant owner Solana address rotation RPC. It **must**
be applied on the correct existing CCT Supabase project only (not any
other TAKATAK tenant), after backup and schema review. The previous
`app.guard_bypass` transaction setting is intentionally ignored.
Only an actual `service_role` JWT or database-verified admin role may
bypass protected fields. A merchant owner rotating their Solana
destination must retain ownership/identity but receive
`solana_wallet_verified=false` and a NULL verified timestamp.

After applying all **16** October migrations, run
`scripts/finance-release-preflight.sql` and
`scripts/finance-ledger-reconciliation.sql`, then actual
authenticated/admin/service-role DB tests including an attacker-set
transaction-local `app.guard_bypass='on'`, field mutation attempts,
Solana wallet address rotation and invalid/nonowner address rejection.
The preflight verifies that protected functions no longer read the
custom GUC or set it, that `anon` cannot execute the merchant wallet
RPC and that `authenticated` can execute it for an owned merchant.

This is a privileged finance schema change: no current-SHA CI build,
database test, authorization to apply SQL, or live deployment has been
verified. No financial release status is changed.
