-- Canada Coin Token — READ-ONLY finance database acceptance gate.
--
-- Execute only against the explicitly verified CCT Supabase project:
--   psql "$CCT_DATABASE_URL" -X -v ON_ERROR_STOP=1 -f scripts/finance-release-preflight.sql
--
-- This script does NOT apply schema migrations, mutate balances or read
-- provider config/secrets. PostgreSQL exits nonzero on any failed assertion.
-- Run AFTER reviewing and applying all approved migrations in time order.
-- The SQL checks are a minimum, not a substitute for authorized role/JWT
-- integration tests, ledger reconciliation and regulatory approval.

BEGIN TRANSACTION READ ONLY;

DO $$
DECLARE
  v_ingest regprocedure;
  v_refund regprocedure;
  v_purchase regprocedure;
  v_conversion regprocedure;
  v_quote_issue regprocedure;
  v_quote_execute regprocedure;
  v_settlement regprocedure;
  v_mark_paid regprocedure;
  v_confirm_deposit regprocedure;
  v_deposit_recon regprocedure;
  v_match_event regprocedure;
  v_phone_verified regprocedure;
  v_record_fraud regprocedure;
  v_notification regprocedure;
  v_solana_verify regprocedure;
  v_solana_verify_legacy regprocedure;
  v_solana_confirm regprocedure;
  v_protected_guard regprocedure;
  v_merchant_solana_wallet regprocedure;
  v_auto jsonb;
  v_pilot_settlements jsonb;
BEGIN
  v_ingest := to_regprocedure('public.ingest_payment_webhook(text,text,text,text,jsonb,text,numeric,text)');
  v_purchase := to_regprocedure('public.purchase_product(uuid,integer,public.token_symbol)');
  v_conversion := to_regprocedure('public.convert_cct_to_ccpt(numeric,text)');
  v_quote_issue := to_regprocedure('public.issue_transaction_quote(text,numeric,uuid,integer)');
  v_quote_execute := to_regprocedure('public.execute_transaction_quote(uuid)');
  v_settlement := to_regprocedure('public.request_settlement(uuid,public.token_symbol,numeric,public.settlement_destination,jsonb)');
  v_mark_paid := to_regprocedure('public.admin_mark_settlement_paid(uuid,text,text)');
  v_confirm_deposit := to_regprocedure('public.confirm_deposit(uuid)');
  v_deposit_recon := to_regprocedure('public.admin_set_deposit_recon(uuid,public.deposit_recon_status,text,text)');
  v_match_event := to_regprocedure('public.admin_match_webhook_event(uuid,uuid)');
  v_refund := to_regprocedure('public.request_refund(uuid,numeric,text)');
  v_phone_verified := to_regprocedure('public.mark_phone_verified(uuid,text)');
  v_record_fraud := to_regprocedure('public.record_fraud_event(uuid,text,public.fraud_severity,text,text,jsonb)');
  v_notification := to_regprocedure('public.create_notification(uuid,text,text,public.notification_type)');
  v_solana_verify := to_regprocedure('public.mark_solana_wallet_verified(uuid,text,text)');
  v_solana_verify_legacy := to_regprocedure('public.mark_solana_wallet_verified(uuid,text)');
  v_solana_confirm := to_regprocedure('public.admin_confirm_solana_payment(uuid,text,boolean)');
  v_protected_guard := to_regprocedure('public.guard_bypass()');
  v_merchant_solana_wallet := to_regprocedure('public.merchant_set_solana_wallet(uuid,text)');

  IF v_ingest IS NULL OR v_purchase IS NULL OR v_conversion IS NULL OR v_quote_issue IS NULL OR v_quote_execute IS NULL
     OR v_refund IS NULL OR v_settlement IS NULL OR v_mark_paid IS NULL
     OR v_confirm_deposit IS NULL OR v_deposit_recon IS NULL OR v_match_event IS NULL OR v_phone_verified IS NULL
     OR v_solana_verify IS NULL OR v_solana_confirm IS NULL
     OR v_record_fraud IS NULL OR v_notification IS NULL
     OR v_protected_guard IS NULL OR v_merchant_solana_wallet IS NULL THEN
    RAISE EXCEPTION 'CCT finance RPC signature missing — inspect applied migration history';
  END IF;

  -- PostgreSQL custom session GUCs are not a trusted authorization
  -- signal. No authenticated caller, including a nested definer RPC,
  -- may turn app.guard_bypass into an admin approval.
  IF pg_get_functiondef(v_protected_guard::oid) ~* 'current_setting[[:space:]]*[(]'
     OR pg_get_functiondef(v_merchant_solana_wallet::oid) ~* 'set_config[[:space:]]*[(]'
     OR has_function_privilege('anon',v_protected_guard,'EXECUTE')
     OR has_function_privilege('authenticated',v_protected_guard,'EXECUTE')
     OR has_function_privilege('anon',v_merchant_solana_wallet,'EXECUTE')
     OR NOT has_function_privilege('authenticated',v_merchant_solana_wallet,'EXECUTE')
  THEN
    RAISE EXCEPTION 'Untrusted PostgreSQL session setting can bypass protected-field guards';
  END IF;

  IF has_function_privilege('anon',v_ingest,'EXECUTE')
     OR has_function_privilege('authenticated',v_ingest,'EXECUTE')
     OR NOT has_function_privilege('service_role',v_ingest,'EXECUTE') THEN
    RAISE EXCEPTION 'Critical: signed webhook ingestion RPC is accessible to untrusted clients';
  END IF;

  IF has_function_privilege('anon',v_confirm_deposit,'EXECUTE')
     OR has_function_privilege('authenticated',v_confirm_deposit,'EXECUTE')
     OR has_function_privilege('service_role',v_confirm_deposit,'EXECUTE') THEN
    RAISE EXCEPTION 'Unverified manual bank deposit credit RPC remains accessible';
  END IF;

  IF has_function_privilege('anon',v_match_event,'EXECUTE')
     OR has_function_privilege('authenticated',v_match_event,'EXECUTE')
     OR has_function_privilege('service_role',v_match_event,'EXECUTE') THEN
    RAISE EXCEPTION 'Unverified manual webhook matching remains callable';
  END IF;

  IF has_function_privilege('anon',v_deposit_recon,'EXECUTE')
     OR NOT has_function_privilege('authenticated',v_deposit_recon,'EXECUTE') THEN
    RAISE EXCEPTION 'Safe admin deposit review permissions missing';
  END IF;

  -- No browser/admin or service-role adapter is permitted to stamp a payout
  -- as paid based on an unchecked manually entered reference.
  IF has_function_privilege('anon',v_mark_paid,'EXECUTE')
     OR has_function_privilege('authenticated',v_mark_paid,'EXECUTE')
     OR has_function_privilege('service_role',v_mark_paid,'EXECUTE') THEN
    RAISE EXCEPTION 'Unverified external payout paid-state RPC remains accessible';
  END IF;

  IF has_function_privilege('anon',v_purchase,'EXECUTE')
     OR has_function_privilege('anon',v_conversion,'EXECUTE')
     OR has_function_privilege('anon',v_refund,'EXECUTE')
     OR has_function_privilege('anon',v_settlement,'EXECUTE') THEN
    RAISE EXCEPTION 'Unauthenticated role can invoke a money-moving RPC';
  END IF;

  IF has_function_privilege('authenticated',v_purchase,'EXECUTE')
     OR has_function_privilege('authenticated',v_conversion,'EXECUTE')
     OR has_function_privilege('service_role',v_purchase,'EXECUTE')
     OR has_function_privilege('service_role',v_conversion,'EXECUTE') THEN
    RAISE EXCEPTION 'Legacy purchase/conversion RPC bypasses the transaction quote contract';
  END IF;

  IF has_function_privilege('anon',v_quote_issue,'EXECUTE')
     OR has_function_privilege('anon',v_quote_execute,'EXECUTE')
     OR NOT has_function_privilege('authenticated',v_quote_issue,'EXECUTE')
     OR NOT has_function_privilege('authenticated',v_quote_execute,'EXECUTE') THEN
    RAISE EXCEPTION 'Transaction quote RPC permissions are incorrect';
  END IF;

  IF has_table_privilege('anon','public.transaction_quotes','SELECT')
     OR has_table_privilege('authenticated','public.transaction_quotes','SELECT')
     OR has_table_privilege('authenticated','public.transaction_quotes','INSERT')
     OR has_table_privilege('authenticated','public.transaction_quotes','UPDATE')
     OR has_table_privilege('authenticated','public.transaction_quotes','DELETE') THEN
    RAISE EXCEPTION 'Browser role can read or mutate authoritative transaction quotes directly';
  END IF;

  IF has_column_privilege('anon','public.payment_providers','config','SELECT')
     OR has_column_privilege('authenticated','public.payment_providers','config','SELECT') THEN
    RAISE EXCEPTION 'Provider credentials column accessible to browser users';
  END IF;
  IF NOT has_column_privilege('authenticated','public.payment_providers','provider_name','SELECT')
     OR NOT has_column_privilege('authenticated','public.payment_providers','status','SELECT') THEN
    RAISE EXCEPTION 'Browser provider status query is broken';
  END IF;

  IF has_column_privilege('authenticated','public.payment_providers','id','SELECT')
     OR has_column_privilege('authenticated','public.payment_providers','created_at','SELECT')
     OR has_column_privilege('authenticated','public.payment_providers','updated_at','SELECT') THEN
    RAISE EXCEPTION 'Legacy provider metadata column privileges are still exposed';
  END IF;

  IF has_function_privilege('anon',v_record_fraud,'EXECUTE')
     OR has_function_privilege('authenticated',v_record_fraud,'EXECUTE')
     OR NOT has_function_privilege('service_role',v_record_fraud,'EXECUTE')
     OR has_function_privilege('anon',v_notification,'EXECUTE')
     OR NOT has_function_privilege('authenticated',v_notification,'EXECUTE') THEN
    RAISE EXCEPTION 'Untrusted browser role can forge fraud events or notifications';
  END IF;

  IF has_function_privilege('anon',v_phone_verified,'EXECUTE')
     OR has_function_privilege('authenticated',v_phone_verified,'EXECUTE')
     OR NOT has_function_privilege('service_role',v_phone_verified,'EXECUTE') THEN
    RAISE EXCEPTION 'Untrusted users can bypass Twilio phone verification';
  END IF;

  IF has_function_privilege('anon',v_solana_verify,'EXECUTE')
     OR has_function_privilege('authenticated',v_solana_verify,'EXECUTE')
     OR NOT has_function_privilege('service_role',v_solana_verify,'EXECUTE')
     OR has_function_privilege('anon',v_solana_confirm,'EXECUTE')
     OR has_function_privilege('authenticated',v_solana_confirm,'EXECUTE')
     OR has_function_privilege('service_role',v_solana_confirm,'EXECUTE')
     OR (v_solana_verify_legacy IS NOT NULL
       AND has_function_privilege('service_role',v_solana_verify_legacy,'EXECUTE')) THEN
    RAISE EXCEPTION 'Unverified Solana ownership/payment confirmation remains callable';
  END IF;

  IF has_table_privilege('anon','public.solana_wallet_links','INSERT')
     OR has_table_privilege('authenticated','public.solana_wallet_links','INSERT')
     OR has_table_privilege('authenticated','public.solana_wallet_links','UPDATE') THEN
    RAISE EXCEPTION 'Untrusted callers can manufacture verified wallet links';
  END IF;

  IF has_table_privilege('authenticated','public.orders','INSERT')
    OR has_table_privilege('authenticated','public.order_items','INSERT')
    OR has_table_privilege('authenticated','public.wallet_balances','UPDATE')
    OR has_table_privilege('authenticated','public.token_transactions','INSERT')
    OR has_table_privilege('authenticated','public.fiat_deposits','UPDATE') THEN
    RAISE EXCEPTION 'Untrusted users can forge orders, balances, deposits or ledger entries';
  END IF;

  -- 2026-12-05 (Taktak) : 20261205230000_close_direct_financial_table_writes.sql
  IF has_table_privilege('authenticated','public.merchant_balances','INSERT')
     OR has_table_privilege('authenticated','public.merchant_balances','UPDATE')
     OR has_table_privilege('authenticated','public.merchant_balances','DELETE')
     OR has_table_privilege('authenticated','public.payment_webhook_events','INSERT')
     OR has_table_privilege('authenticated','public.payment_webhook_events','UPDATE')
     OR has_table_privilege('authenticated','public.payment_webhook_events','DELETE')
     OR has_table_privilege('authenticated','public.refunds','DELETE')
     OR has_table_privilege('anon','public.merchant_balances','UPDATE')
     OR has_table_privilege('anon','public.payment_webhook_events','INSERT') THEN
    RAISE EXCEPTION 'Browser sessions (even admin) can edit merchant balances, payment events or delete refunds';
  END IF;

  IF has_table_privilege('authenticated','public.refunds','INSERT')
     OR has_column_privilege('authenticated','public.refunds','amount','UPDATE')
     OR has_column_privilege('authenticated','public.refunds','status','UPDATE') THEN
    RAISE EXCEPTION 'Refund forgery: clients can directly insert/change amount or status';
  END IF;
  IF NOT has_column_privilege('authenticated','public.refunds','merchant_notes','UPDATE') THEN
    RAISE EXCEPTION 'Merchant refund notes permission missing';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger
      WHERE tgrelid = 'public.fiat_deposits'::regclass
        AND tgname = 'trg_cct_deposit_quote'
        AND NOT tgisinternal
        AND tgenabled IN ('O','A')
  ) THEN
    RAISE EXCEPTION 'Customer deposit quote integrity trigger is missing';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes
    WHERE schemaname = 'public' AND tablename = 'payment_webhook_events'
      AND indexname = 'uq_cct_webhook_provider_event'
  ) OR NOT EXISTS (
    SELECT 1 FROM pg_indexes
    WHERE schemaname = 'public' AND tablename = 'token_transactions'
      AND indexname = 'uq_cct_ledger_one_credit_per_deposit'
  ) THEN
    RAISE EXCEPTION 'Signed webhook replay or deposit credit unique index missing';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes
    WHERE schemaname = 'public' AND tablename = 'settlement_requests'
      AND indexname = 'uq_cct_settlement_payment_reference'
  ) OR NOT EXISTS (
    SELECT 1 FROM pg_indexes
    WHERE schemaname = 'public' AND tablename = 'refunds'
      AND indexname = 'uq_cct_one_active_refund_per_order'
  ) THEN
    RAISE EXCEPTION 'Payout reference or active refund uniqueness guard missing';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_indexes
    WHERE schemaname='public' AND tablename='token_transactions'
      AND indexname='uq_cct_one_wallet_debit_per_settlement'
  ) THEN
    RAISE EXCEPTION 'One-debit-per-paid-merchant-settlement guard missing';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.settlement_requests s
    WHERE s.status='paid'
      AND NOT EXISTS (
        SELECT 1 FROM public.token_transactions t
        WHERE t.related_settlement_id=s.id
          AND t.token=s.token_symbol AND t.amount=-s.approved_amount
          AND t.tx_type='adjustment'
      )
  ) THEN
    RAISE EXCEPTION 'Paid merchant settlement has no exact external-payout wallet debit';
  END IF;

  SELECT value INTO v_auto FROM public.app_settings
    WHERE key='auto_confirm_matched_deposits';
  IF v_auto IS DISTINCT FROM 'false'::jsonb THEN
    RAISE EXCEPTION 'Auto-confirming customer deposits is not disabled';
  END IF;

  SELECT value INTO v_pilot_settlements FROM public.platform_settings
    WHERE key='pilot_settlements_enabled';
  IF v_pilot_settlements IS DISTINCT FROM 'false'::jsonb THEN
    RAISE EXCEPTION 'Pilot merchant payouts are not disabled';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.payment_webhook_events
    WHERE external_event_id IS NOT NULL
    GROUP BY provider_name, external_event_id HAVING count(*) > 1
  ) OR EXISTS (
    SELECT 1 FROM public.token_transactions
    WHERE related_deposit_id IS NOT NULL AND tx_type='purchase_credit'
    GROUP BY related_deposit_id HAVING count(*) > 1
  ) THEN
    RAISE EXCEPTION 'Duplicate external payment events/deposit credits; reconcile audit ledger';
  END IF;
END;
$$;

SELECT
  'CCT finance SQL read-only acceptance' AS control,
  'PASS: RPC and phone verification ACLs, client financial write denial, quote/index/no-go and replay controls' AS result;

ROLLBACK;
