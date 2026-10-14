-- Payment replay protection for the CCT internal ledger.
-- Apply only after examining existing duplicate rows. This migration intentionally
-- fails instead of silently deleting finance/audit evidence.
--
-- The HTTP webhook verifies HMAC/timestamp before reaching the service-role RPC.
-- These unique indexes are the separate, REQUIRED database layer that makes
-- concurrent retries unable to credit the same deposit twice.

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM public.payment_webhook_events
    WHERE external_event_id IS NOT NULL
    GROUP BY provider_name, external_event_id
    HAVING count(*) > 1
  ) THEN
    RAISE EXCEPTION
      'Duplicate payment webhook event IDs exist. Review and reconcile duplicates before installing replay protection.';
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.token_transactions
    WHERE related_deposit_id IS NOT NULL AND tx_type = 'purchase_credit'
    GROUP BY related_deposit_id
    HAVING count(*) > 1
  ) THEN
    RAISE EXCEPTION
      'Duplicate purchase credits exist for a deposit. Reconcile the ledger and wallet balances before installing replay protection.';
  END IF;
END $$;

-- Each authenticated provider event may be ingested only once, even if the
-- webhook is retried concurrently. Unrelated manual/legacy events with NULL
-- external IDs are excluded; new signed events require an ID at the HTTP edge.
CREATE UNIQUE INDEX IF NOT EXISTS uq_cct_webhook_provider_event
  ON public.payment_webhook_events (provider_name, external_event_id)
  WHERE external_event_id IS NOT NULL;

-- Guarantees at-most-once wallet deposit credit across the admin confirmation
-- RPC AND webhook auto-confirm RPC. A duplicate insert aborts the whole
-- database transaction, including any earlier balance UPDATE in that RPC.
CREATE UNIQUE INDEX IF NOT EXISTS uq_cct_ledger_one_credit_per_deposit
  ON public.token_transactions (related_deposit_id)
  WHERE related_deposit_id IS NOT NULL AND tx_type = 'purchase_credit';

-- Safety default. Keep manual finance approval until the signed provider
-- adapter, automated reconciliation, legal/compliance, and replay tests pass.
-- The launch team must independently approve any future activation.
UPDATE public.app_settings
SET value = 'false'::jsonb
WHERE key = 'auto_confirm_matched_deposits';
