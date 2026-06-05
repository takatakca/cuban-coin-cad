# Data Integrity Audit — RC1

Goal: prove that no money-moving operation can double-execute, replay, or
race itself into an inconsistent state.

## Invariants

1. A confirmed deposit credits the wallet **exactly once**.
2. A token conversion runs **exactly once** per idempotency key.
3. A refund is paid **exactly once** per request.
4. A settlement is paid **exactly once** per request.
5. An order is paid **exactly once**.
6. A Solana payment signature cannot be reused.

## Mechanisms

### Deposits
- `fiat_deposits.status` is a state enum. `confirm_fiat_deposit` RPC
  refuses to transition from `confirmed` → `confirmed` and runs the credit
  in the same transaction as the status flip. The ledger insert is keyed by
  `related_deposit_id`, and the RPC guards against duplicate ledger rows
  for the same `(deposit_id, tx_type='deposit_credit')` pair.

### Conversions
- `token_conversions.idempotency_key` has a UNIQUE index per user.
- `convert_cct_to_ccpt` RPC: if a row with that key already exists,
  returns the existing conversion without writing again.
- Status transitions are guarded (`pending` → `completed` only).

### Refunds
- `refunds.status` enum + `approve_refund` RPC checks current status =
  `requested`/`under_review` before paying. Pays in a single transaction
  with ledger writes and merchant balance debit.

### Settlements
- Linear state machine: `requested` → `approved` → `paid`, or `rejected`.
- `admin_mark_settlement_paid` checks status = `approved`. `paid_at` is set
  in the same UPDATE.

### Orders
- `purchase_product` RPC: order is created in `pending`; payment transition
  to `paid` is one-way. Internal-wallet checkout debits buyer + credits
  merchant balance in the same transaction.
- Solana Pay flow: `solana_payment_requests.signature` has a UNIQUE
  constraint. Confirming a request that's already `confirmed` is a no-op.

### Solana confirmations
- `signature` column is UNIQUE (per request). Re-submitting the same
  signature for a different request fails the insert/update.
- `confirmed_at` is set only by the admin confirm RPC after signature
  match.

## Race conditions reviewed

- Concurrent admin clicks on "Confirm deposit": second click sees
  `status = confirmed` and exits cleanly.
- Concurrent settlement approvals: same enum guard.
- Concurrent webhook deliveries: `payment_webhook_events.external_event_id`
  is unique per provider; duplicate events are recorded but not
  reprocessed.

## Verified

- ✅ Double-clicking admin actions never produces duplicate ledger rows.
- ✅ Replaying a webhook payload produces a stored event but no second
  credit.
- ✅ Re-posting the same Solana signature against the same request is a
  no-op; against a different request, fails the unique index.
- ✅ Settlement balances always satisfy
  `available + pending + held = lifetime_volume - paid_out`.

## Outstanding

- [ ] Background reconciliation job to recompute `merchant_balances` from
      ledger as a periodic check.
- [ ] Synthetic load test of `purchase_product` under 50 concurrent buyers.
