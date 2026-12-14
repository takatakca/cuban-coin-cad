# Cuban Coin CAD / CCC successor audit — 2026-12-14

Status: SOURCE/CI HAS PRIOR GREEN CHECKPOINTS; 100% LIVE NOT CERTIFIED. This is a read-only infrastructure/production audit plus documentation only. No merge, deploy, DNS, Coolify, database, migration, payment, email, reset, secret, OTP, signature, or external send.

## Authoritative state
- Repository: https://github.com/takatakca/cuban-coin-cad
- main SHA: 164ffb4a0d3403597b125cfe1b0847908b79078f (verified via GitHub branches API).
- Latest main commits are documentation-only: c7c9c954... and 164ffb4a...; current HEAD commit message: docs: finalize Dec 13 B-02 B-03 access recheck [skip ci].
- No open PRs; main open issues 0.
- Latest Actions run #49029204239 on main SHA 525c8762... is FAILURE in the disposable PostgreSQL and off-server build jobs, but both jobs have steps=[] and downloadable logs return BlobNotFound. This is a runner/log allocation failure before tests start, not a code/test failure.
- Last known full executable green checkpoint remains Actions #49028878992 on 0ff3d3c7a8c0457d5e31aaf757589a7e68b7cda0: build + PostgreSQL 16 disposable migration/role/security harness SUCCESS; gated deployment SKIPPED. This does not certify the later docs-only HEAD as a deployment.

## Decisions already closed
- B-01 architecture: option A, Supabase-compatible self-hosted PostgreSQL on Coolify.
- Canonical product scope: CCT + CCPT closed merchant credits; CUBA is historical only. No mint, mainnet, public trading, liquidity or cash-out.
- Competitor analysis already complete in docs/COMPETITOR_GAP_ANALYSIS.md: Katapulk (2026-12-09) and TropiPay (2026-12-06). Existing source-level improvements include merchant fulfillment profiles and append-only order-stage timeline. Do not duplicate this review.

## Hard blockers still open
1. B-02 Coolify/PostgreSQL: O-19 remains OWNER / TO DO; prior Coolify token rotated/dead; no authenticated Coolify/SSH/PostgreSQL action; no real CCT_DATABASE_URL in tracked source; CCT Supabase project nndsraaxbmfqkcruxobl absent from connected Supabase inventory. No actual backup or restore can be executed.
2. Backup/restore/migrations: NOT RUN on production. Need actual target identification, real backup, restore into disposable isolated DB, then ordered migrations and complete acceptance/ledger/RLS/RPC tests.
3. B-03 public domain: holding page is ready in deploy/holding-page/README.md but NOT PUBLISHED. Coolify static-sites app g3v2a2r0xohtcpsdnmkjk4ip is shared; no authenticated isolated write path. Do not overwrite it blindly.
4. LIVE: current canadatoken.ca root, /api/health and exact runtime SHA cannot be freshly verified with available network access. Historical 2026-12-09 live evidence showed misleading FairTrade Crypto claims and /api/health 404; it is not a current 2026-12-14 observation. No current release SHA is proven.
5. TAKATAK identity: master scope cct is absent; MASTER_API_SCOPES previously verified only 1lv,on2go,foodhub. Transaction-bound MFA remains fail-closed.
6. PSP: canonical HMAC ingress source exists, but no actual provider agreement or provider-native signature contract/adapter evidence.
7. Regulatory: signed/registered evidence for applicable FINTRAC, Bank of Canada, counsel sanctions/1992 order and PSP approvals remains absent. No live merchant/payment activation.

## Exact sequence after access
1. Restore owner-authorized Coolify access (O-19) and identify exact CCT service/database.
2. Take a real consistent backup; restore into a disposable isolated PostgreSQL target and prove integrity.
3. Apply ordered migrations only after restore; run PostgreSQL acceptance, finance preflight, ledger reconciliation, RLS/RPC authenticated/anonymous tests.
4. Inspect shared static-sites routing; publish holding page only to canadatoken.ca with isolated routing and explicit authorization.
5. Verify fresh HTTPS, /api/health and exact served SHA; remove misleading claims from public domain.
6. Close TAKATAK cct identity/MFA, native PSP signature and regulatory/legal gates with real owner/provider/counsel evidence before any transaction feature activation.

## Safety
No RESET, email, payment, purchase, OTP/code, signature or secret. Do not touch inntime.ca or Délices d'Aden. Never substitute a different Supabase project for CCT. Never claim a CI run with zero steps as a test result.
