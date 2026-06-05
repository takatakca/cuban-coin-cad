-- Reset demo / seed data for an internal pilot.
--
-- Run ONLY against a non-production environment, or against a freshly
-- provisioned pilot environment before merchants and users are onboarded.
--
-- This script removes operational records (transactions, settlements,
-- disputes, compliance flags) but keeps minimal scaffolding (exchange
-- rates, app/platform settings, launch checklist, payment providers, and
-- the curated demo merchant if you choose to keep it).
--
-- Usage:
--   psql "$DATABASE_URL" -f scripts/reset-demo-data.sql
--
-- Safety:
--   - Wrapped in a transaction.
--   - Comment out any DELETE you want to skip before running.
--   - Will refuse to run if there are confirmed deposits totalling more
--     than 1,000 CAD in the last 30 days (set GUC to override).

BEGIN;

DO $$
DECLARE
  recent_volume numeric;
  allow_override boolean := current_setting('cct.allow_reset', true) = 'true';
BEGIN
  SELECT COALESCE(SUM(fiat_amount), 0) INTO recent_volume
  FROM public.fiat_deposits
  WHERE status = 'confirmed' AND created_at > now() - interval '30 days';

  IF recent_volume > 1000 AND NOT allow_override THEN
    RAISE EXCEPTION
      'Refusing to reset: % CAD in confirmed deposits in last 30 days. SET cct.allow_reset = ''true'' to override.',
      recent_volume;
  END IF;
END $$;

-- Operational data (in dependency order)
DELETE FROM public.solana_payment_requests;
DELETE FROM public.solana_transactions;
DELETE FROM public.payment_webhook_events;
DELETE FROM public.deposit_documents;
DELETE FROM public.report_exports;
DELETE FROM public.fraud_events;
DELETE FROM public.compliance_flags;
DELETE FROM public.disputes;
DELETE FROM public.refunds;
DELETE FROM public.settlement_requests;
DELETE FROM public.token_conversions;
DELETE FROM public.token_transactions;
DELETE FROM public.order_items;
DELETE FROM public.orders;
DELETE FROM public.fiat_deposits;
DELETE FROM public.notifications;
DELETE FROM public.incident_reports;
DELETE FROM public.admin_audit_logs;

-- Merchant balances reset (keep merchant rows, zero the balances).
UPDATE public.merchant_balances
   SET available_balance = 0,
       pending_balance = 0,
       held_balance = 0,
       lifetime_volume = 0,
       updated_at = now();

-- User limits reset (keep rows so app settings remain consistent).
UPDATE public.user_limits
   SET current_daily_volume = 0,
       current_monthly_volume = 0,
       last_daily_reset = CURRENT_DATE,
       last_monthly_reset = CURRENT_DATE,
       updated_at = now();

-- Wallet balances reset (keep wallets, zero balances).
UPDATE public.wallet_balances
   SET balance = 0,
       updated_at = now();

-- KEEP (do not touch):
--   - auth.users, profiles, user_roles
--   - merchants, products
--   - exchange_rates, app_settings, platform_settings
--   - payment_providers
--   - launch_checklist
--   - solana_token_mints, solana_wallet_links
--   - kyc_cases, kyc_documents, merchant_documents

COMMIT;

-- Verify counts after running:
--   SELECT relname, n_live_tup
--   FROM pg_stat_user_tables
--   WHERE schemaname = 'public'
--   ORDER BY relname;
