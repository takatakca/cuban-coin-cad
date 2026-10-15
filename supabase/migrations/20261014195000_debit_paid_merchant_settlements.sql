-- P0: A completed external merchant payout MUST consume the matching
-- merchant's token wallet balance and produce a unique debit journal entry.
--
-- Old admin_mark_settlement_paid removed only merchant_balances.held_balance.
-- The actual wallet retained the paid credits and could be spent again.
-- Do not apply until historic paid settlements are independently reconciled.
--
-- Using the established tx_type='adjustment' (with a dedicated foreign key)
-- avoids unsafe use of newly added PostgreSQL enum labels in a migration txn.

ALTER TABLE public.token_transactions
  ADD COLUMN IF NOT EXISTS related_settlement_id uuid
  REFERENCES public.settlement_requests(id);

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM public.settlement_requests sr
    WHERE sr.status = 'paid'
      AND NOT EXISTS (
        SELECT 1 FROM public.token_transactions tt
         WHERE tt.related_settlement_id = sr.id
      )
  ) THEN
    RAISE EXCEPTION 'Prior merchant payouts have no wallet debit evidence: reconcile historic paid settlements before enabling ledger settlement debit';
  END IF;
END;
$$;

CREATE UNIQUE INDEX IF NOT EXISTS uq_cct_one_wallet_debit_per_settlement
  ON public.token_transactions (related_settlement_id)
  WHERE related_settlement_id IS NOT NULL;

CREATE OR REPLACE FUNCTION public.admin_mark_settlement_paid(
  p_id uuid, p_reference text, p_notes text
) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public
AS $$
DECLARE
  v_c uuid := auth.uid();
  v_s record;
  v_m_wallet uuid;
  v_amt numeric;
BEGIN
  IF NOT public.has_role(v_c,'admin') THEN RAISE EXCEPTION 'Forbidden'; END IF;

  -- Admin authentication alone never authorizes a financial settlement.
  -- Existing approved legacy requests could otherwise be marked paid even
  -- after a pilot was disabled. Both release switches must be explicitly ON.
  IF NOT EXISTS (
    SELECT 1 FROM public.platform_settings
    WHERE key = 'pilot_mode_enabled' AND value = 'true'::jsonb
  ) OR NOT EXISTS (
    SELECT 1 FROM public.platform_settings
    WHERE key = 'pilot_settlements_enabled' AND value = 'true'::jsonb
  ) THEN
    RAISE EXCEPTION 'Pilot merchant settlements are disabled';
  END IF;

  IF p_reference IS NULL OR length(trim(p_reference)) < 6 THEN
    RAISE EXCEPTION 'Verified external payment reference required';
  END IF;

  SELECT * INTO v_s FROM public.settlement_requests
    WHERE id = p_id FOR UPDATE;
  IF NOT FOUND OR v_s.status <> 'approved' THEN
    RAISE EXCEPTION 'Settlement must be approved before payout';
  END IF;
  v_amt := v_s.approved_amount;
  IF v_amt IS NULL OR v_amt <= 0 THEN RAISE EXCEPTION 'Invalid approved amount'; END IF;

  SELECT w.id INTO v_m_wallet
  FROM public.wallets w
  JOIN public.merchants m ON m.owner_user_id=w.user_id
  WHERE m.id=v_s.merchant_id;
  IF v_m_wallet IS NULL THEN
    RAISE EXCEPTION 'Merchant wallet missing: reconcile before payout';
  END IF;

  -- Lock/consume held reserve and wallet credit within one DB transaction.
  -- If wallet value was already spent while the settlement was pending,
  -- fail closed instead of marking an external payment as completed.
  UPDATE public.merchant_balances
     SET held_balance = held_balance - v_amt, updated_at=now()
   WHERE merchant_id=v_s.merchant_id
     AND token_symbol=v_s.token_symbol AND held_balance >= v_amt;
  IF NOT FOUND THEN RAISE EXCEPTION 'Merchant payout reserve is missing'; END IF;

  UPDATE public.wallet_balances
     SET balance = balance - v_amt, updated_at=now()
   WHERE wallet_id=v_m_wallet AND token=v_s.token_symbol AND balance >= v_amt;
  IF NOT FOUND THEN RAISE EXCEPTION 'Merchant wallet has insufficient payout credit'; END IF;

  INSERT INTO public.token_transactions(
    wallet_id, token, amount, tx_type, related_settlement_id, memo
  ) VALUES (
    v_m_wallet, v_s.token_symbol, -v_amt, 'adjustment', v_s.id,
    'Merchant settlement payout; independently verified external payment'
  );

  UPDATE public.settlement_requests
    SET status='paid',payment_reference=trim(p_reference),
        compliance_notes=COALESCE(p_notes,compliance_notes),
        paid_by=v_c,paid_at=now()
    WHERE id=p_id;

  INSERT INTO public.notifications(user_id,title,message,type)
    SELECT m.owner_user_id,'Settlement paid',
      'Settlement of '||v_amt||' '||v_s.token_symbol::text||' recorded.','success'
      FROM public.merchants m WHERE m.id=v_s.merchant_id;

  INSERT INTO public.admin_audit_logs(
    admin_user_id,action,target_table,target_id,details
  ) VALUES (
    v_c,'mark_settlement_paid','settlement_requests',p_id,
    jsonb_build_object('reference',trim(p_reference),
      'amount',v_amt,'token',v_s.token_symbol)
  );
END;
$$;

REVOKE ALL ON FUNCTION public.admin_mark_settlement_paid(uuid,text,text)
  FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_mark_settlement_paid(uuid,text,text)
  TO authenticated, service_role;

-- Negative tests (after authorized DB migration):
-- 1) rejected/requested/paid settlement cannot be marked paid again
-- 2) insufficient held funds => no paid state, no debit
-- 3) insufficient merchant token wallet => no paid state, no debit
-- 4) authorized payout => one ledger debit, one held balance release
-- 5) repeat payout => no extra balance change; unique reference enforced
-- 6) pre-existing payouts require independent reconciliation first
