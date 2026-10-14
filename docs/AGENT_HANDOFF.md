# Current agent handoff — 2026-10-14 (newest, authoritative)

> This section supersedes the historical handoff notes below. Always inspect
> the real `main` HEAD and GitHub Actions at resume time. No autonomous
> background worker was installed or claimed.

## Repository / last pushed SHA
- Repository: `takatakca/cuban-coin-cad`; branch `main`.
- Last verified Git SHA **before this handoff update**: `c1f7506259b822ce8ee207227c6a38938ba0e2b5`.
  This handoff edit and final worklog commit necessarily advance `main`.
- Open PRs and issues at the start of the session: none.
- GitHub Actions run `38615741985`: build/security tests PASS on previous HEAD.
- GitHub Actions run `38623291950` (#70): **13 source security checks,
  3 executable HMAC tests and TanStack Start build all PASS**; guarded
  Cloudflare pilot job SKIPPED. Newer documentation commits must be
  checked independently.

## Latest task completed — pushed to main
1. `supabase/migrations/20261014192000_harden_refund_request_idempotency.sql`:
   lock paid order in refund-request RPC, validate original ledger token,
   prevent duplicate active refunds using partial unique index. Historic
   duplicates cause migration failure rather than deleting evidence.
2. `scripts/finance-release-preflight.sql`: **read-only** live Postgres
   acceptance that fails on incorrect privileged RPC grants, payment
   configuration leakage, customer refund write access, replay/duplicate
   indexes, quote trigger, financial settings or duplicate event/credits.
   It has NOT run on the CCT database.
3. `src/lib/payment-signature.ts`: isolated HMAC verification and 5-minute
   timestamp bound; `src/routes/api/webhooks/payments.$provider.ts` uses
   the new module and safely acknowledges the same previously ingested
   event ID without allowing changed amount/reference to re-credit funds.
   `tests/payment-signature.test.ts` has 3 real WebCrypto tests.
4. `src/routes/api/health.ts`: public minimal GET /api/health liveness
   and release SHA, returns **not_checked** for DB/PSP. The CI pipeline
   stamps `VITE_CCT_RELEASE_SHA` from GitHub SHA for both normal build
   and gated Cloudflare pilot builds.
5. `tests/security-contracts.test.mjs`: now 13 static source contract
   regressions, plus Bun 3 runtime cryptographic tests. CI temporarily
   failed in runs #63/#64 because of an escaped test regex; the regex
   was fixed in commit `61674a377f4c54559883a05e2ce901e2daa8249e`.
   Runs #65/#66/#67/#70 verified successful.
6. `AGENTS.md` and `docs/PROJECT_STATUS.md`, `docs/TASK_QUEUE.md`,
   `docs/DEPLOYMENT.md`, `docs/GITHUB_DEPLOYMENT.md`,
   `docs/DECISIONS.md`, this handoff and `WORKLOG.md` updated.

## Currently in progress / next exact action
1. Inspect latest `main` SHA and final GitHub Actions job. Confirm success
   of 13 static source checks, 3 cryptographic tests and build; if a job
   fails, read logs, fix and re-push without bypassing protections.
2. Authorized admin must make the existing CCT Supabase project visible
   to the connector. Repository `.env` contains a project URL, but its
   project ID is **not among the 5 projects visible** to the connected
   Supabase account. DO NOT apply migrations to any of those unrelated
   TAKATAK projects.
3. After verifying CCT identity, compare live SQL schema/migration history
   and take a backup. Apply **8** October 2026 finance security migrations
   in timestamp order (18:00, 18:10, 18:30, 18:40, 18:50, 19:00, 19:10,
   19:20). No migrations were applied by this agent. Investigate any
   historic duplicate-event/credit/refund/payout data before applying.
4. Run `psql "$CCT_DATABASE_URL" -X -v ON_ERROR_STOP=1
   -f scripts/finance-release-preflight.sql` on verified CCT DB only.
   Run RLS/JWT-negative role tests and concurrent finance ledger tests,
   confirm audit/refund/settlement accounting and no-go launch flags.
5. Confirm the target Cloudflare/MochaHost owner, runtime and domain.
   Obtain verified approval flags, deployment secrets and legal/PSP/sanctions
   clearances. Deploy gated isolated pilot only after approval, inspect
   `/api/health` on the actual Worker URL, compare exact full Git SHA,
   then perform end-to-end smoke tests. Production money flows remain OFF.
6. Continue safe source work on MFA step-up, native bank/PSP verification
   adapter and tenant-scoped TAKATAK identity once signed contracts exist.

## Verified actions / errors / deployment truth
- Verified GitHub API: read `AGENTS.md`, worklog/handoff, SQL migrations,
  risk function schema, current branch/history, Actions jobs and logs;
  updated files directly on authorized `main`, never forced a branch.
- CI executed `node --test tests/security-contracts.test.mjs`,
  `bun test tests/payment-signature.test.ts`, and `bun run build`
  successfully in Actions #70. Source-only/static tests do not verify
  actual database state; 3 runtime tests do exercise HMAC logic.
- Supabase project LIST succeeded, but the configured CCT project URL
  did not match any connected project. No authorized CCT SQL session,
  migration or backups were available.
- No Cloudflare pilot or public production deploy confirmed; guarded
  deploy was skipped, not successful. Live canadatoken.ca deployed SHA,
  DNS origin, PSP native adapter, FINTRAC/regulatory and Cuba settlement
  approval all remain unverified.
- No secrets stored in the handoff. Do not print Supabase publishable,
  service-role, payment HMAC, cloud API or Twilio tokens.

---

# Historical handoff — superseded by current section above


**Date:** 2026-10-14
**Repository:** `takatakca/cuban-coin-cad`
**Branch:** `main`
**Last verified GitHub commit before this handoff update:**
`37d9d45aa52a00ae7cd57360b5852215e8671746`
(the handoff's own commit is newer; always re-read
`refs/heads/main` before the next edit).
**Open PRs/issues during inspection:** none.

## Last finished engineering task

Hardened financial authorization in GitHub source:

- New migration `20261014183000_harden_marketplace_checkout.sql`:
  removes the legacy two-argument purchase overload, enforces KYC/risk,
  merchant country (CA→CCT, CU→CCPT), approved merchants, valid prices,
  self-payment restriction, wallet debit and merchant credit within one
  transaction.
- New migration `20261014184000_secure_payment_ingest_permissions.sql`:
  revoke PUBLIC/anon/authenticated EXECUTE on privileged
  `ingest_payment_webhook`; keep service_role only. Revoke broad SELECT
  on `payment_providers`, exposing only nonsecret name/status columns
  to the browser.
- Added `tests/security-contracts.test.mjs` and the corresponding CI
  financial-security regression step to `.github/workflows/cct-ci.yml`.
- New conversion migration `20261014185000_harden_cct_conversion.sql`
  guards KYC, trusted risk checks, same-key concurrent retries and active
  conversion settings. Seven source-regression checks now cover core financial
  boundaries. Migration is committed, NOT applied to the real database.
- New settlement migration `20261014190000_harden_settlement_reservations.sql`
  guards negative hold/release, overbooking, partial-approval rejection
  overcredit, paid-state replay and reused external payout references.
  This is committed but **not applied**. Financial ledger reconciliation
  remains an independent required task.
- New refund migration `20261014191000_harden_refund_accounting.sql`
  limits direct user/merchant refund writes and prevents unbacked credits
  after validating the original order/token and merchant liquidity.
  Ninth static security regression included; migration **not applied**.
- Kept previous October 2026 replay/quote migrations and signed server
  webhook handler intact.
- Created `docs/PROJECT_STATUS.md`, `docs/TASK_QUEUE.md`,
  `docs/DECISIONS.md`; updated `docs/DEPLOYMENT.md`, `AGENTS.md`
  and this canonical handoff.

## Currently in progress

Check latest GitHub Actions run on `main` and ensure the newly added
`node --test tests/security-contracts.test.mjs` step passes along with
the Bun production build. If failed, read that run's failed job logs and
repair code/tests; commit to `main` without force-push.

## Verification performed

- GitHub read of `refs/heads/main` established previous head
  `8ad81ba6b827f2648a5675f48020b333956675b5`.
- Read `AGENTS.md`, `.agent/CONTINUATION.md`, `WORKLOG.md`,
  `docs/DEPLOYMENT.md`, security/DB migration code and latest finance
  RPC implementations.
- GitHub search: no open PRs/issues.
- GitHub Actions initial build after previous session's work:
  run `38611174942` **success**.
- GitHub Actions build after checkout migration:
  run `38613558908` **success**.
- Security-source regression tests and build **passed** in Actions run
  `38613772616` for commit `c6aba5bcdce557a3afe319588095048ae8f68671`.
  Pilot deployment job was correctly **skipped**. Check the newest HEAD
  Actions run separately before claiming current build is verified.
- Supabase project SQL/migration management previously returned
  `You do not have permission to perform this action`; migration
  application could **not** be verified.
- A live HTTP fetch for `https://canadatoken.ca` in this session was
  inaccessible; it does not prove an up-to-date deployment.

## GitHub pushes and files changed

- `40764ca34e26960373fd2b35b4c0c7a0dd7c7320`:
  `supabase/migrations/20261014183000_harden_marketplace_checkout.sql`
- `446d0d7d51d88b98a9ee86828256c9e24ea321f8`:
  `supabase/migrations/20261014184000_secure_payment_ingest_permissions.sql`
- `af8a007f8e0c1273174f57abcaa4bac674a1f1a5`:
  `tests/security-contracts.test.mjs`
- `c6aba5bcdce557a3afe319588095048ae8f68671`:
  `.github/workflows/cct-ci.yml`
- `adda64f8b5d47fdf6dcdd59daa7d581aec9601e9`:
  `supabase/migrations/20261014185000_harden_cct_conversion.sql`
- `af725cb73f9e0fec3582f8ab9ac22c99d352fd40`:
  `tests/security-contracts.test.mjs` (7th regression test)
- `c39dea4b6954391de97689a358b6b093b95f940f`:
  `supabase/migrations/20261014190000_harden_settlement_reservations.sql`
- `c6d64e86ff0e99d03feae192e08b84eb41110e72`:
  same settlement migration hardened further against paid-state replay
- `02e3b9ddc9d3da899e8efd8bd87bce9d696ba39a`:
  `tests/security-contracts.test.mjs` (8th settlement regression test)
- `96c7da31415183e4bd5ad978738d4568fc0f34ca`:
  `supabase/migrations/20261014191000_harden_refund_accounting.sql`
- `b4c549309f6949eaaee144157d06d4fe4c87ecc4`:
  `tests/security-contracts.test.mjs` (9th refund regression test)
- Later documentation commits: `PROJECT_STATUS.md`,
  `TASK_QUEUE.md`, `DECISIONS.md`, `DEPLOYMENT.md`, `AGENTS.md`,
  and this handoff. Recheck current `main` SHA.

## Actual deployment status

**Code: pushed to GitHub main.**
**Off-server build:** security-regression + build successful for run
`38613772616`; newest HEAD run pending independent verification.
**Cloudflare pilot:** gating variables intentionally off / not confirmed
enabled; the deployment job has been skipped.
**Supabase migrations:** source files committed, **not applied or verified**.
**Production domain:** origin, deployed SHA and payment readiness unknown.
**Financial launch:** NOT APPROVED / NOT DEPLOYED.

Do not declare production ready, alter public DNS or switch on
`auto_confirm_matched_deposits`, `mainnet_enabled`,
`public_trading_enabled`, Canada cash-out or Cuba cash-out.

## Known issues and external access required

1. Authorized access to the correct Supabase project with permission to
   inspect schema, migration history, security advisors and apply vetted
   migrations. First inspect for duplicate ledger entries; preserve audit
   records. Apply the seven new migrations in timestamp order, then verify
   unauthenticated RPC/config denial and authenticated checkout edge cases.
2. Cloudflare account scope and GitHub environment `cct-pilot` secrets;
   both opt-in deployment approval variables and appropriate compliance
   reviewers. Never print signing keys or service-role secrets.
3. Independent verification of `canadatoken.ca` hosting/DNS/release SHA,
   without assuming a Lovable or MochaHost deploy.
4. Legal/FINTRAC/PSP sanctions clearance before facilitating live
   Canada–Cuba payments or token redemptions.
5. Verified TAKATAK master API source authorization/entitlement contract for
   a `cct` vertical; don't fabricate shared identity permissions.

## Exact next action for the next agent

1. GET GitHub `main` HEAD and newest Actions build run, inspect jobs/logs.
2. If security-contract tests fail, fix and commit directly to authorized
   `main` after checking other agent changes.
3. Then inspect refund/settlement and accounting race conditions and add tests
   without enabling real-money flows.
4. If authorized Supabase access becomes available, inspect migration
   history, validate backup, apply the seven queued finance migrations,
   and test RLS, replay rejection, quote tampering, CA/CU routing,
   elevated-risk rejection and settlement accounting.
5. Update `WORKLOG.md`, `docs/PROJECT_STATUS.md`,
   `docs/TASK_QUEUE.md`, and this handoff with actual outcomes.

This handoff is intentionally specific enough for another agent to resume
without recreating the repository or guessing launch readiness.
