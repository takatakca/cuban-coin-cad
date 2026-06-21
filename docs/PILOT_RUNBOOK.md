# Canada Coin Token — Pilot Runbook

> **Status:** Internal pilot only. No public launch. No mainnet. No public trading.

## Pilot goals
1. Validate end-to-end customer flow: signup → KYC → deposit → purchase → support.
2. Validate merchant flow: application → approval → orders → settlement request.
3. Stress-test compliance workflows (KYC review, flags, disputes, refunds).
4. Collect qualitative feedback to harden UX before any wider launch.
5. Produce evidence package for legal, FINTRAC-aware compliance, and PSP conversations.

## Who to invite
- **Customers (target ≤ 25):** trusted contacts in Canada with real Canadian phone numbers; mix of new and returning users.
- **Merchants (target ≤ 10):** small Cuba-facing businesses already in our network; at least 2 product, 2 service, 2 remittance-style use cases.
- **Admin testers:** internal QA, compliance reviewer, ops lead.

Do **not** invite anyone you cannot reach by phone within 24h.

## Pre-pilot checklist (admin)
- [ ] Pilot mode ON (`pilot_mode_enabled = true`)
- [ ] Public signup OFF (`public_signup_enabled = false`)
- [ ] Invite-only registration ON
- [ ] `max_pilot_users` and `max_pilot_merchants` set
- [ ] `pilot_deposits_enabled = true`
- [ ] `pilot_settlements_enabled = false` until first dry-run is approved
- [ ] `pilot_solana_pay_enabled = true` (devnet only)
- [ ] Mainnet/public trading switches confirmed OFF
- [ ] Backup verified (see `docs/BACKUP_RECOVERY.md`)
- [ ] Incident playbook reviewed (see `docs/PRODUCTION_READINESS.md`)

## Daily admin checklist
1. Review pending KYC cases (`Admin → KYC`).
2. Review pending deposits (`Admin → Deposits`).
3. Review compliance flags and fraud events.
4. Review open disputes and refund requests.
5. Review new feedback (`Admin → Pilot → Feedback`).
6. Update pilot participant notes and onboarding status.
7. Confirm task completion percentage trending up.

## Merchant checklist (provided to each merchant)
- Submit application + documents.
- Receive first test order.
- Update order status (acknowledged → fulfilled).
- Submit a settlement test request (only when enabled).
- Submit at least one feedback entry.

## Customer checklist (provided to each customer)
- Create account using invite code.
- Verify phone.
- Submit KYC.
- Request a small CAD deposit (e.g. 20–50 CAD).
- Complete one marketplace purchase.
- Optionally test Solana Pay on devnet.
- Submit at least one feedback entry.

## Feedback review process
- Triage daily; mark `reviewing` within 24h.
- Resolve or dismiss within 5 business days; reply via notifications.
- Tag recurring themes for the weekly retro.
- Export CSV weekly for the operations log.

## Weekly retro
- Review feedback themes and onboarding funnel.
- Review compliance incidents.
- Decide which `launch_checklist` items to move to `in_progress` / `completed`.
- Update `docs/RC1_REPORT.md` deployment readiness score.

## Go / no-go criteria before any wider launch
- ≥ 10 merchants and ≥ 20 customers completed full pilot tasks.
- Zero unresolved high-severity compliance flags older than 7 days.
- KYC false-positive rate < 5%.
- Average feedback rating ≥ 4.0/5.
- Settlement dry-run executed and reconciled with bank statement.
- Backup + restore drill executed within the last 30 days.
- External legal, FINTRAC-aware compliance, and PSP sign-off documented.
- Penetration test report on file with no unresolved high-severity findings.

> Until every item above is green, mainnet and public signup remain OFF.
