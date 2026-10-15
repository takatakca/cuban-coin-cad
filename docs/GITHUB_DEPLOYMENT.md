# GitHub-first deployment — Canada Coin Token

This repository is the source of truth. The historical public website at
`canadatoken.ca` **must not** be assumed to run this repo: verify its DNS,
hosting provider, HTTP response and deployment version before changing traffic.
The live site may present legacy FairTrade Crypto content that is inconsistent
with this application's closed-loop, restricted merchant MVP.

## Current build target

The code uses **TanStack Start, Vite, and a Cloudflare Workers build plugin**.
It is **not** a static React SPA. Route handlers such as payment webhooks, OTP,
wallet signatures and other privileged server functions require a real server
runtime. Copying `dist/` to a MochaHost public_html folder alone is not a
valid deployment. Do not build on a resource-constrained MochaHost cPanel
terminal.

## GitHub Actions included

`.github/workflows/cct-ci.yml` now builds on every push to `main` using
the committed `bun.lock`. It does **not** transfer money, change DNS, apply
migrations or publish to production.

A separate Cloudflare **pilot** deployment job is included but safely
disabled until the repository variables are both `true`:

- `CCT_PILOT_DEPLOY_ENABLED`
- `CCT_PILOT_COMPLIANCE_APPROVED`

The worker name is `canadatoken-pilot`; no production custom domain or
DNS route is changed by this job. Configure the GitHub environment `cct-pilot`
and require reviewers if available. Provide these repository secrets:

- `CLOUDFLARE_API_TOKEN` with narrowly scoped Worker deployment permission
- `CLOUDFLARE_ACCOUNT_ID`
- `CCT_VITE_SUPABASE_PUBLISHABLE_KEY` (publishable, not service-role)

And this repository variable:

- `CCT_VITE_SUPABASE_URL`
- `CCT_PILOT_URL` — exact HTTPS `*.workers.dev` hostname for the isolated
  `canadatoken-pilot` Worker; used for required post-deploy SHA verification.

Server-only runtime variables (such as `SUPABASE_SERVICE_ROLE_KEY`,
`TWILIO_AUTH_TOKEN`, `PAYMENT_WEBHOOK_SECRET_...`) are configured in the
*deployment environment*, not in GitHub build output and never as `VITE_*`.
Use least-privilege secrets and do not commit credentials.

## Alternative: MochaHost / Contabo

Before selecting MochaHost/Contabo, prepare a verified Node.js deployment
adapter for TanStack Start. This repo currently uses a Cloudflare-oriented
plugin and entry point (`vite.config.ts`, `src/server.ts`,
`wrangler.jsonc`). A Node deployment requires adapting the server target
and validating server routes, session handling, environment bindings,
SSR/hydration and websocket/network behavior. **Do not claim MochaHost
compatibility until those checks pass.**

Build artifacts should be generated in GitHub Actions and delivered over
SSH only after the Node runtime adapter and server configuration are
validated; use an atomic release folder, health checks, rollback and an
explicit permission boundary for secrets.

## Launch sequence

1. Validate who currently serves `canadatoken.ca` and where its DNS points.
2. Confirm the approved production or pilot infrastructure.
3. Review `docs/PRODUCTION_READINESS.md`, `docs/SECURITY_AUDIT.md`, and
   `docs/ROLE_AUDIT.md`.
4. Apply migrations through the authorized database deployment process;
   the new replay-protection migration must be successfully applied before
   accepting signed payment notifications.
5. Keep `mainnet_enabled`, `public_trading_enabled`, and
   `auto_confirm_matched_deposits` disabled.
6. Set up an approved payment provider/adapter; never send a native PSP
   event straight to the canonical CCT webhook endpoint.
7. Enable the guarded pilot job only after approvals and configuration.
8. Verify the pilot worker URL and authentication, roles, ledger invariants,
   and signed webhook behavior. Pilot approval is **not** public launch approval.
9. Route the public domain only after the legal/regulatory approval,
   compliance controls, payment contracts, and operational acceptance have
   been recorded.

## Verify the running Worker release

The CI build and pilot build stamp `VITE_CCT_RELEASE_SHA` with the exact
GitHub Actions commit. The TanStack Start server exposes the minimal
`GET /api/health` endpoint, returning `status`, `service`, `release`,
and truthful `financial_database: not_checked` /
`payment_providers: not_checked` fields.

After the gated Cloudflare pilot deploy succeeds, inspect the Workers
deployment URL from the official job log (do not guess hostnames) and run:

```sh
curl -fsS -H 'Cache-Control: no-cache' "https://VERIFIED-PILOT-WORKER-URL/api/health"
```

Compare the `release` value to the intended full commit SHA, then
record response, endpoint/TLS/DNS checks, deployment ID and job URL in
`docs/AGENT_HANDOFF.md`. Healthy HTTP does not prove healthy payment
or ledger infrastructure; separately run authenticated finance SQL
preflight and PSP verification before accepting real money.

The build job includes 17 financial source-contract checks and three
cryptographic webhook signature tests (as of the latest source changes).
The source tests have **not** been rerun successfully on the latest SHA:
recent Actions jobs have received no hosted runner and ended before steps
started. The last confirmed full green build is run #79. Those do not substitute for
live SQL integration, provider or compliance approvals.

## Rollback

Disable `CCT_PILOT_DEPLOY_ENABLED` immediately to stop new automatic
pilot deployments. Revert the offending GitHub commit, redeploy the last
known-good Worker version, and inspect financial audit logs. Database
changes are forward-only; never drop or delete financial audit records as a
rollback shortcut. Restore through the audited backup/recovery process.

## Outstanding infrastructure

Until GitHub environments, Cloudflare permissions, Supabase access, secrets,
domain routing and regulatory approvals are verified, **no automatic live
deployment is claimed**. The build workflow is ready to run once GitHub
accepts it, but its successful execution must be checked in Actions.

## October 14 runner-availability blocker

Latest sampled GitHub Actions run #104 (`38628509306`) ended in
**failure before any commands started**: zero steps and empty `runner_name`
in GitHub's job record. Similar behavior occurred in runs #80 onward,
while #79 previously succeeded. Resolve Actions runner allocation/quota,
billing, repository policy or platform incident; do not switch to unverified
manual pushes or claim a new build passed. Once runners return, re-run
source/security tests and compile the **actual HEAD**.

The financial SQL safety patches are now **11 new migrations** (ending in
`20261014200000_lock_unverified_solana_confirmation.sql`). Migrate only
the verified CCT Supabase project after backup, reconcile historic payouts,
then run both `scripts/finance-release-preflight.sql` and
`scripts/finance-ledger-reconciliation.sql`. Cloudflare remains gated
and live finance launch is not authorized.

---

### Automated Cloudflare pilot proof

The guarded deployment job now requires `CCT_PILOT_URL`. After Wrangler
publishes the isolated Worker, GitHub Actions fetches
`$CCT_PILOT_URL/api/health` and **fails** if the service identity, HTTP
liveness, or full `release` SHA does not match the current
`github.sha`. The URL must have the shape
`https://<verified-worker>.<account>.workers.dev` with no
path/trailing slash; production `canadatoken.ca` is refused. Finance
database status remains `not_checked` rather than implying a financial
readiness result. Obtain the precise Worker URL from Cloudflare; do not
invent a hostname. This is not permission to enable the deployment
approval flags, real-money processing or routing the public domain.

The post-deploy verification step has not been run: GitHub Actions
hosted runners have not started for current commits and the pilot job
remains explicitly skipped.
