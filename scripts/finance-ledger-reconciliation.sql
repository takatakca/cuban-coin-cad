-- CANADA COIN TOKEN: READ-ONLY general ledger reconciliation and release gate.
-- Run ONLY on confirmed CCT Supabase DB after approved migrations are applied:
--
--   psql "$CCT_DATABASE_URL" -X -v ON_ERROR_STOP=1 \
--     -f scripts/finance-ledger-reconciliation.sql
--
-- No PII, account numbers or transaction details are printed. This file
-- raises on any inconsistency, so a green CI build cannot conceal unbacked
-- wallet credits. Investigate mismatches using privileged finance procedures,
-- never delete/update ledger evidence simply to force this query to pass.

BEGIN TRANSACTION READ ONLY;

DO $$
DECLARE
  v_count bigint;
BEGIN
  -- For each wallet and token, stored balance must reconcile to EVERY
  -- immutable credit/debit event in token_transactions. Check all wallets,
  -- including those that have no transactions yet.
  WITH journal AS (
    SELECT wallet_id, token, SUM(amount) AS expected
      FROM public.token_transactions
     GROUP BY wallet_id, token
  )
  SELECT count(*) INTO v_count
    FROM public.wallet_balances wb
    LEFT JOIN journal j
      ON j.wallet_id = wb.wallet_id AND j.token = wb.token
   WHERE wb.balance IS DISTINCT FROM COALESCE(j.expected, 0);
  IF v_count > 0 THEN
    RAISE EXCEPTION '% wallet/token balances differ from the immutable journal', v_count;
  END IF;

  -- Every journal aggregate must have a corresponding wallet balance row.
  SELECT count(*) INTO v_count
    FROM (
      SELECT wallet_id, token FROM public.token_transactions
      GROUP BY wallet_id, token
    ) j
    LEFT JOIN public.wallet_balances wb
      ON wb.wallet_id = j.wallet_id AND wb.token = j.token
   WHERE wb.id IS NULL;
  IF v_count > 0 THEN
    RAISE EXCEPTION '% wallet/token journal groups have no corresponding balance row', v_count;
  END IF;

  SELECT count(*) INTO v_count FROM public.wallet_balances
   WHERE balance < 0;
  IF v_count > 0 THEN
    RAISE EXCEPTION '% wallet balances are negative', v_count;
  END IF;

  SELECT count(*) INTO v_count FROM public.merchant_balances
   WHERE available_balance < 0 OR held_balance < 0 OR pending_balance < 0;
  IF v_count > 0 THEN
    RAISE EXCEPTION '% merchant reserves are negative', v_count;
  END IF;

  -- Every completed refund is balanced by one positive customer journal
  -- entry and one negative merchant journal entry for the same order/token.
  SELECT count(*) INTO v_count FROM (
    SELECT related_order_id, token,
           SUM(amount) AS net_amount,
           COUNT(*) FILTER (WHERE tx_type='refund_credit') AS credits,
           COUNT(*) FILTER (WHERE tx_type='refund_debit') AS debits
      FROM public.token_transactions
     WHERE tx_type IN ('refund_credit','refund_debit')
     GROUP BY related_order_id, token
     HAVING SUM(amount) <> 0
        OR COUNT(*) FILTER (WHERE tx_type='refund_credit')
             <> COUNT(*) FILTER (WHERE tx_type='refund_debit')
        OR related_order_id IS NULL
  ) unbalanced_refunds;
  IF v_count > 0 THEN
    RAISE EXCEPTION '% refund journal groups lack balanced merchant debits', v_count;
  END IF;

  -- One completed marketplace order has one buyer debit and one seller
  -- ledger credit; repeated debits should not be collapsed or forgiven.
  SELECT count(*) INTO v_count FROM (
    SELECT related_order_id, token
      FROM public.token_transactions
     WHERE tx_type='marketplace_spend' AND related_order_id IS NOT NULL
     GROUP BY related_order_id, token
    HAVING COUNT(*) > 1
  ) duplicates;
  IF v_count > 0 THEN
    RAISE EXCEPTION '% marketplace orders have duplicate buyer debits', v_count;
  END IF;

  -- Internal marketplace spend and merchant receipt form a balanced pair.
  -- A missing seller ledger credit must not be disguised by merchant reserve
  -- updates, and a seller credit with no buyer debit is unbacked funding.
  SELECT count(*) INTO v_count FROM (
    SELECT related_order_id, token
      FROM public.token_transactions
     WHERE tx_type IN ('marketplace_spend','merchant_settlement')
     GROUP BY related_order_id, token
    HAVING related_order_id IS NULL
       OR count(*) FILTER (WHERE tx_type='marketplace_spend') <> 1
       OR count(*) FILTER (WHERE tx_type='merchant_settlement') <> 1
       OR SUM(amount) <> 0
  ) unbalanced_orders;
  IF v_count > 0 THEN
    RAISE EXCEPTION '% marketplace purchases lack balanced buyer and merchant journals', v_count;
  END IF;

  -- A payment credit without an existing deposit reference is a provenance
  -- failure. Source migrations require deposit linkage for manual/PSP credit.
  SELECT count(*) INTO v_count FROM public.token_transactions
   WHERE tx_type='purchase_credit' AND related_deposit_id IS NULL;
  IF v_count > 0 THEN
    RAISE EXCEPTION '% purchase credits lack deposit provenance', v_count;
  END IF;

  -- Approved/paid settlement reservations must stay covered by held funds.
  -- Administrative holds may ADD held value, but cannot make it fall below
  -- outstanding settlement obligations.
  WITH reservations AS (
    SELECT merchant_id, token_symbol,
           SUM(CASE WHEN status='approved' THEN approved_amount ELSE requested_amount END) AS required_hold
      FROM public.settlement_requests
     WHERE status IN ('requested','in_review','approved')
     GROUP BY merchant_id, token_symbol
  )
  SELECT count(*) INTO v_count FROM reservations r
  LEFT JOIN public.merchant_balances mb
    ON mb.merchant_id=r.merchant_id AND mb.token_symbol=r.token_symbol
  WHERE mb.id IS NULL OR mb.held_balance < r.required_hold OR r.required_hold IS NULL;
  IF v_count > 0 THEN
    RAISE EXCEPTION '% unsettled merchant requests exceed held reserves', v_count;
  END IF;
END;
$$;

SELECT 'PASS: CCT wallet journal, refund pairs, purchase references, merchant reserves' AS reconciliation;

ROLLBACK;
