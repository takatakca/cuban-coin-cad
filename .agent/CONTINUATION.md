# CCT Continuation

## Objective
Continue Canada Coin Token as a secure premium financial/merchant vertical inside GROUPE TAKATAK.

## Current GitHub truth
- Repository: takatakca/cuban-coin-cad
- Main head inspected: 5681dd652bdf4eba831e478076e080e40d420dd3 (latest commit visible through repository history during this session).
- Recent work includes Phase 13 risk/session/rate-limit foundation, customer money UX, ProductComposite homepage, status language, command palette, AI assistant shell, wallet/Phantom UX, marketplace and admin command navigation.
- No .agent/CONTINUATION.md existed on main when inspected.

## Important mismatch to resolve
The conversation describes additional Lovable edits dated after the latest GitHub commit visible to this connector. The Lovable project ID supplied in prior context could not be resolved by the current Lovable connector. Do not overwrite or assume those unpushed edits. GitHub remains the source of truth until the actual current Lovable state is synchronized.

## Verified code findings
- package.json has Vite build and lint scripts; no GitHub Actions workflow was found at the common workflow paths inspected.
- src/lib/status.ts exists and maps internal deposit/risk/payment states to customer language.
- src/components/TransactionReview.tsx exists.
- src/components/search/CommandPalette.tsx exists and is wired into AppShell.
- src/components/assistant/AssistantLauncher.tsx exists and uses a right-side sheet.
- Phantom wallet connection and verification flow exist.
- /buy already uses customer-facing “Add money” language and exchange-rate data paths.
- /transfer and dashboard already use the money-action architecture.

## TAKATAK integration discovery
Actual takatak-v1 was inspected.
- Master identity model uses MasterIdentity + SourceProfile.
- Source profiles use sourceApplication + externalUserId and identityId.
- Master identity resolution is exposed at /api/v1/identity/resolve-person.
- Merchant resolution is exposed at /api/v1/identity/resolve-merchant.
- Events endpoint exists at /api/v1/events.
- Requests use the master API authorization/signature boundary.
- OTP endpoints exist under /api/v1/auth/otp/send and /api/v1/auth/otp/verify.
- TAKATAK currently validates the master-API source application as “1lv” in the inspected identity/events implementation. CCT must not pretend it is an accepted production source until TAKATAK explicitly supports a CCT source/application contract.
- TAKATAK has a real master identity/source-profile architecture; CCT should integrate through that boundary rather than creating a second master CRM or direct database connection.

## Security invariants
Preserve RLS, KYC, fraud controls, risk assessments, rate limits, session controls, idempotency, payment verification, pilot gates, devnet-only Solana controls, and no-public-trading restrictions.

## Product priority
1. Verify/synchronize actual current Lovable/GitHub state.
2. Verify typecheck/build of the current frontend.
3. Finish Add Money visual/flow polish.
4. Finish Transfer visual/flow polish.
5. Integrate TAKATAK Auth/OTP/account experience only against real contracts.
6. Finalize Phantom/connector states.
7. Finalize AI concierge with read/prepare/human-confirm boundary.
8. Finish Marketplace/Merchant UX.
9. Finish Admin Risk Command Center.
10. Responsive/security/adversarial QA.
11. Commit/push.
12. Deploy only after validation and existing production gates.
13. Verify live deployment.

## Last action
Claimed continuation work in WORKLOG.md with commit aa88b8efaa84b976726d53f622779125c6065767.

## Next action
Reconcile the actual current Lovable workspace state with GitHub before modifying product code. If the Lovable project is unavailable to the current connector, do not fabricate a build result; use the GitHub main state and available CI/deployment evidence only.

## 2026-10-14 — GitHub-first continuation (ChatGPT)

Changes committed **directly to main** after inspecting the previous work and confirming no open PRs:

- Signed payment webhook edge at `src/routes/api/webhooks/payments.$provider.ts`: canonical HMAC timestamp+raw-body gate, strict event validation, active-provider check, server-only 32+ character secret, adapter required for each PSP's native signature. Unconfigured ingress now fails closed.
- `src/routes/transfer.tsx`: Canadian merchants accept **CCT**, Cuban merchants **CCPT**, unknown merchant countries fail closed, sufficient balance and valid price checked; conversions reuse their idempotency key on same-amount retry.
- `src/components/TransactionReview.tsx`: blocked/manual/step-up risk decisions cannot authorize payment via an unverified checkbox. Real step-up authentication is an outstanding backend feature.
- `src/routes/buy.tsx`: strong cryptographically random reference codes.
- New additive DB migrations (committed but **NOT applied**): `20261014180000_payment_webhook_replay_protection.sql` (prevent repeat provider event IDs or repeat deposit ledger credits) and `20261014181000_enforce_deposit_quote.sql` (Postgres-side fiat/CCT quote validation). Migrations fail safely if duplicate finance data already exists; reconcile, do not delete audit evidence.
- `.github/workflows/cct-ci.yml`: off-server locked Bun build on `main`; guarded Cloudflare **pilot only** workflow with two opt-in GitHub variables and environment secrets, without changing production routes. Initial workflow run `38610321371` confirmed successful build; pilot deployment correctly skipped. See `docs/GITHUB_DEPLOYMENT.md`.
- Updated deployment, environment and security audit guides: former assumptions about automatic Lovable publishing are not reliable for GitHub or MochaHost.

External blockers:
1. Connected Supabase project inspection, migration listing and SQL operations returned `You do not have permission to perform this action`. Therefore live database migrations, RLS verification and payment credit invariants are **unverified**. Do not enable signed live webhook integrations or auto-confirmation yet.
2. GitHub deploy pilot deliberately skipped because configuration and compliance approvals are not present or verified. The active public domain is **not verified** as serving this repository.
3. Legal/regulatory/PSP/sanctions approvals for a Canada↔Cuba financial platform and production finance transactions remain required. Keep `mainnet_enabled`, `public_trading_enabled`, `auto_confirm_matched_deposits`, and unauthorized settlements OFF.
4. TAKATAK master identity source `cct` is not yet a verified accepted API client/source. Integration must wait for a real tenant-scoped signed contract; do not forge master identity permissions.
5. Current build uses TanStack Start Cloudflare Worker server entry, not a static site; a MochaHost/Contabo Node adapter requires separate work and validation.

Next agent: confirm current main head and run status, inspect/apply DB migrations with proper access, complete true server-verified MFA step-up/risk checks, inspect purchase RPC country-token enforcement, reconcile actual domain hosting, configure approved pilot and verify end-to-end before any real-money launch. Preserve all committed work and do not assume the historic Lovable project is synchronized.
