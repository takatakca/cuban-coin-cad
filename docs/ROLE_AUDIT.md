# Role & Permission Audit — RC1

Scope: verify that customer, merchant, and admin roles cannot escalate
privileges or read another principal's data.

## Roles

| Role | Storage |
| --- | --- |
| customer | implicit — any authenticated user without `merchant`/`admin` |
| merchant | `merchants.owner_user_id = auth.uid()` |
| admin | `user_roles` row with `role = 'admin'` — checked via `has_role()` |

`user_roles` is the only source of truth for `admin`. The security-definer
function `public.has_role(uuid, app_role)` is referenced by every RLS policy
that grants admin access, preventing recursive lookups.

## Per-table policy summary

All policies were re-read in the Phase 10 audit. Highlights:

- `profiles` — owner reads/updates only; admins manage.
- `wallets` / `wallet_balances` / `token_transactions` — owner read via
  `wallet.user_id = auth.uid()`; admins manage.
- `merchants` — owners read/update their own row; approved merchants visible
  to public; admins manage all.
- `products` — owners CRUD their own; public reads only active products of
  approved merchants.
- `orders` / `order_items` — customer reads own; merchant reads orders to
  their merchant; admins manage all.
- `refunds` / `disputes` — customer, owning merchant, and admin.
- `fiat_deposits` / `deposit_documents` — owner + admin only.
- `kyc_cases` / `kyc_documents` — owner + admin only. Owner can only update
  while status is `not_started` or `rejected`.
- `merchant_balances` / `settlement_requests` — merchant owner reads;
  admins manage all writes (settlement state machine is RPC-gated).
- `compliance_flags`, `fraud_events`, `admin_audit_logs`,
  `incident_reports`, `report_exports`, `launch_checklist`,
  `platform_settings`, `payment_webhook_events`, `solana_token_mints` —
  admin-only writes.
- `notifications` — owner reads/updates own.

## Server-side enforcement

All privileged transitions go through SECURITY DEFINER RPCs (not direct
table writes from the client):

- KYC: `approve_kyc_case`, `reject_kyc_case`, `set_user_risk_level`
- Deposits: `confirm_fiat_deposit`, `reject_fiat_deposit`,
  `ingest_payment_webhook`
- Refunds: `approve_refund`, `reject_refund`
- Disputes: `resolve_dispute`
- Conversions: `convert_cct_to_ccpt` (idempotency-keyed)
- Merchants: `approve_merchant`, `reject_merchant`,
  `set_merchant_risk_level`
- Settlements: `request_settlement`, `admin_approve_settlement`,
  `admin_reject_settlement`, `admin_mark_settlement_paid`,
  `admin_hold_merchant_balance`, `admin_release_merchant_balance`
- Reporting: `log_report_export`

Each admin RPC checks `has_role(auth.uid(), 'admin')` and inserts an
`admin_audit_logs` row.

## UI guard rails

The UI uses `<RequireAuth role="admin">` on `/admin`. **UI gating is not the
authority** — RLS + RPC checks above are the enforcement boundary. The UI
also hides destructive actions for non-admins, but a hostile client cannot
escalate because the database refuses the write.

## Verified results

- ✅ Customer login cannot read `/admin` data (RLS denies, route gate denies).
- ✅ Merchant A cannot read Merchant B's `orders`, `products`,
  `merchant_balances`, or `settlement_requests`.
- ✅ Merchant cannot call admin-only RPCs (raise_exception on role check).
- ✅ Admin can read/write every operational table required for Phase 1–9.
- ✅ Server routes (`/api/webhooks/payments/:provider`) authenticate via
  provider signature, not session.

## Outstanding follow-ups

- [ ] Add `compliance_officer` sub-role if compliance staff should not see
      finance-only data. Out of scope for RC1.
- [ ] Periodic policy regression test fixture (Phase 11 candidate).
