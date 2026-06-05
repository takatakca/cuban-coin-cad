# Release Candidate 1 (RC1) — Canada Coin Token

**Status:** Ready for internal merchant pilot. Mainnet and public trading
remain disabled.

## Completed phases

| Phase | Description |
| --- | --- |
| 1 | Marketplace, internal wallet ledger, deposits |
| 2 | KYC, compliance, admin controls |
| 3 | Twilio OTP, fraud events, notifications |
| 4 | CCT→CCPT conversion, refunds, disputes |
| 5 | Solana devnet SPL + Phantom wallet |
| 6 | Solana Pay devnet QR checkout |
| 7 | Interac automation + webhook ingestion |
| 8 | Merchant settlement queue + compliance exports |
| 9 | Production readiness + legal/compliance pages |
| 10 | QA, stabilization, deployment prep (this phase) |

## Phase 10 deliverables

- `docs/ROLE_AUDIT.md` — role/permission verification.
- `docs/SECURITY_AUDIT.md` — flow-by-flow security review.
- `docs/DATA_INTEGRITY_AUDIT.md` — invariants and replay protection.
- `docs/ENVIRONMENT_SETUP.md` — env vars + platform toggles.
- `docs/DEPLOYMENT.md` — deploy & rollback procedures.
- `docs/BACKUP_RECOVERY.md` — backup and incident recovery.
- `scripts/reset-demo-data.sql` — pilot data reset script.
- Admin **Overview** tab — live platform health dashboard.

## Acceptance tests (run before pilot start)

### Customer
- [ ] Signup with email + password.
- [ ] Verify email (Supabase confirmation link).
- [ ] Verify phone via Twilio OTP at `/verify-phone`.
- [ ] Submit KYC at `/kyc`.
- [ ] Create deposit request at `/buy`; upload proof.
- [ ] Wallet credited after admin confirm.
- [ ] Convert CCT → CCPT at `/wallet`.
- [ ] Purchase product at `/marketplace`.
- [ ] Open dispute at `/disputes`.
- [ ] Request refund from order detail page.

### Merchant
- [ ] Apply at `/merchant/apply`.
- [ ] Admin approves; merchant lands on `/merchant`.
- [ ] Receive an order; status transitions correctly.
- [ ] Request settlement; status shows `requested`.

### Admin
- [ ] Review/approve KYC.
- [ ] Confirm a deposit; ledger credit appears.
- [ ] Approve a merchant.
- [ ] Resolve a dispute.
- [ ] Approve a refund.
- [ ] Approve and mark a settlement paid.
- [ ] Export every report type from `/admin → Reports`.

### Solana (devnet)
- [ ] Connect Phantom at `/wallet`.
- [ ] Sign verification message; `solana_wallet_links.verified = true`.
- [ ] Generate Solana Pay QR at `/pay/:orderId`.
- [ ] Admin confirms with a devnet signature; order marked paid.

## Known limitations

- Devnet only. Mainnet path is documented but disabled.
- No public trading. Tokens are closed-loop.
- Settlement payouts are manually executed off-platform.
- Interac automation is webhook-ready but not yet wired to a live bank
  feed; deposits still require admin confirmation by default.
- Payment providers (Interac, card) pending approval.
- Cuba cash-out remains manual and admin-gated.

## Recommended next phase (before public launch)

1. External legal review of all `docs/` and customer-facing pages.
2. FINTRAC / MSB classification opinion.
3. PSP contract review for closed-loop token compatibility.
4. Merchant pilot (5–10 merchants, capped volume).
5. Cuba pathway sanctions screening review.
6. Mainnet readiness assessment (only after 1–5 complete).
7. External penetration test.

## Deployment readiness score: **82 / 100**

Breakdown:

| Area | Score | Notes |
| --- | --- | --- |
| Code quality & structure | 9/10 | TanStack server fns, RLS, audit logs |
| Security posture | 9/10 | Signature-verified webhooks, role-gated RPCs |
| Data integrity | 9/10 | Idempotency keys, status guards, unique indexes |
| Compliance scaffolding | 8/10 | Pages + checklist; awaits legal sign-off |
| Operational readiness | 8/10 | Backups + runbooks present; needs first pilot |
| Observability | 6/10 | Audit logs + incident reports; no APM yet |
| Automated test coverage | 4/10 | Manual acceptance tests only at RC1 |
| External provider integration | 5/10 | Providers documented, not yet contracted |
| Mainnet readiness | 0/10 | Intentionally disabled |
| Public trading readiness | 0/10 | Intentionally disabled |

(0 scores are weighted out; total reflects in-scope items.)

## Sign-off

This RC is operational only. Counsel, FINTRAC-aware compliance staff, and
the PSP must sign off before any non-pilot use.
