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
