# Canada Coin Token — priority task queue

Keep tasks factual and update their state when the actual GitHub/database
result has been verified. Avoid duplicating work in open pull requests.

| Priority | Task | Status | Verification required |
| --- | --- | --- | --- |
| P0 | Enforce merchant CCT/CCPT and KYC/risk in checkout RPC | Code committed | Apply `20261014183000_harden_marketplace_checkout.sql`; test authenticated adversarial calls |
| P0 | Protect payment ingestion RPC from public access | Code committed | Apply `20261014184000_secure_payment_ingest_permissions.sql`; anon/authenticated forbidden; service role permitted |
| P0 | Hide provider config JSON/webhook secrets | Code committed | Verify anon can SELECT only `provider_name,status`; config denied |
| P0 | Prevent repeated deposit credit and webhook event processing | Code committed | Apply `20261014180000_payment_webhook_replay_protection.sql`; reconcile duplicates first |
| P0 | Verify Postgres quote against active exchange rates | Code committed | Apply `20261014181000_enforce_deposit_quote.sql`; direct API tamper rejection |
| P0 | Review settlement/refund/balance double-entry invariants | Settlement+refund SQL hardening committed; actual accounting reconciliation still open | Apply `20261014190000_harden_settlement_reservations.sql`, `20261014191000_harden_refund_accounting.sql`, and `20261014192000_harden_refund_request_idempotency.sql`; verify concurrent requests and accounting |
| P0 | Connect authorized Supabase project | Blocked: no verified CCT project in connected project list | Listed projects are other TAKATAK verticals; identify the correct CCT project, back up, inspect migration state, then apply approved migrations and run `scripts/finance-release-preflight.sql` |
| P0 | Get payment provider/financial compliance sign-off | Blocked: external | Counsel, regulatory classification, PSP and Canada–Cuba sanctions clearances |
| P1 | Verify CI build and financial-security regression tests | 13 static + 3 HMAC tests wired in CI; previous successful run confirmed | Run `38623007910` succeeded after HMAC change; verify final HEAD run, including build and crypto tests |
| P1 | Add server-verified MFA/step-up bound to transaction | Open | OTP/MFA challenge and server-side verification; never trust a checkbox |
| P1 | Harden conversion RPC concurrency and risk/identity gates | Code committed, database unverified | Apply `20261014185000_harden_cct_conversion.sql`; test same-key parallel calls, changed amount, KYC and risk gates |
| P1 | Secure audit exports, provider config and server log PII | Open | RLS policies, least privilege, retention and secrets audit |
| P1 | TAKATAK identity integration | Blocked: tenant/source contract | Add authorized `cct` source in master API with scoped permissions; verify entitlements |
| P1 | Identify current public site infrastructure/DNS and deployed commit | Health code + commit SHA injection committed, live host unverified | Fetch `/api/health` on actual approved Worker/public hostname, compare exact full `release` SHA to GitHub + TLS/DNS/Workers logs |
| P1 | Deploy isolated Cloudflare pilot | Blocked: secrets and approval flags | Manual approval, Cloudflare environment credentials, deploy logs, `/api/health` full release SHA verification + smoke test |
| P1 | Verify UX on phone/tablet/desktop | Open | Accessible navigation, checkout, empty/error/pending states, performance |
| P2 | Provider-specific native webhook verification adapter | Canonical HMAC verifier and retry handling tested; native PSP adapter blocked by provider contract | Verify native PSP signatures before canonical HMAC normalization; real duplicate/conflict tests against migrated CCT database |
| P2 | Automated merchant balance reconciliation, backup restore | Open | Recompute from ledger, alert on discrepancy, test restore |
| P2 | Devnet end-to-end Solana payment tests | Open | Non-mainnet wallet, QR and reference signature replay testing |
| P2 | Customer/merchant bilingual content and support polish | Open | French Canadian + English copy, genuine support flows |
| P3 | Public financial launch | Strictly gated | All P0 gates complete, documented approvals, verified operation |

## No-go defaults

Do not enable mainnet, public trading, Canada cash-out,
unapproved Cuba merchant redemption, or automatic deposit confirmation.
Never store service-role or partner signing secrets in `VITE_*` variables.

## Next exact executable task

Inspect the latest GitHub Actions build/security-regression job for `main`.
If failed, correct the code/tests and push. Next, inspect the June 2026
money-moving SQL and strengthen the remaining refund/conversion guards without
changing the public financial launch state. The conversion hardening code is
now committed; verify its SQL deployment and run adversarial tests. The Supabase migration rollout
cannot proceed until authorized project access is available. Run the
read-only live acceptance script immediately after authorized rollout.
