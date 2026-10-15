-- Guard merchant settlement accounting against over-reservation, negative
-- administrative holds, releasing already-reserved payouts and approved
-- settlement rejection over-refunds. No external payout is initiated here.
--
-- Previous implementations used nonlocking SELECTs and GREATEST(0, ...)
-- on a held balance, potentially masking insufficient reserves.
-- The migration is committed for controlled review/application; live payouts
-- remain blocked until regulatory, provider and finance reconciliations pass.

CREATE OR REPLACE FUNCTION public.request_settlement(
  p_merchant_id uuid, p_token public.token_symbol, p_amount numeric,
  p_destination public.settlement_destination, p_details jsonb
) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_user uuid := auth.uid();
  v_m record;
  v_available numeric;
  v_id uuid;
  v_disputes int;
  v_flags int;
  v_pilot_enabled boolean;
  v_pilot_settlements_enabled boolean;
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  IF p_amount IS NULL OR p_amount <= 0 OR round(p_amount, 4) <> p_amount THEN
    RAISE EXCEPTION 'Invalid settlement amount';
  END IF;
  IF p_destination IS NULL THEN RAISE EXCEPTION 'Settlement destination is required'; END IF;

  SELECT (value)::text::boolean INTO v_pilot_enabled
    FROM public.platform_settings WHERE key = 'pilot_mode_enabled';
  SELECT (value)::text::boolean INTO v_pilot_settlements_enabled
    FROM public.platform_settings WHERE key = 'pilot_settlements_enabled';
  -- Fail closed when either approval toggle is absent or disabled.
  -- Previously pilot_mode_enabled=false accidentally bypassed the
  -- settlements-disabled check, exposing requests outside the pilot.
  IF v_pilot_enabled IS DISTINCT FROM true
    OR v_pilot_settlements_enabled IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'Pilot merchant settlements are disabled';
  END IF;

  SELECT * INTO v_m FROM public.merchants
    WHERE id = p_merchant_id AND owner_user_id = v_user;
  IF NOT FOUND OR v_m.status <> 'approved' THEN
    RAISE EXCEPTION 'Merchant not approved or not owned by caller';
  END IF;
  IF v_m.risk_level IN ('high','blocked') THEN
    RAISE EXCEPTION 'Merchant settlement requires compliance review';
  END IF;

  IF v_m.country::text = 'CU' THEN
    IF NOT COALESCE(v_m.cuba_redemption_allowed, false) THEN
      RAISE EXCEPTION 'Cuba redemption not authorized for this merchant';
    END IF;
    IF p_token <> 'CCPT' OR p_destination <> 'cuba_authorized_provider' THEN
      RAISE EXCEPTION 'Invalid Cuba token or payout channel';
    END IF;
  ELSIF v_m.country::text = 'CA' THEN
    IF p_token <> 'CCT' THEN
      RAISE EXCEPTION 'Canadian merchant settlement requires CCT';
    END IF;
    -- Canadian cash-out/bank-transfer is out of scope for the closed-loop
    -- pilot. Bank transfer would otherwise create an unauthorized exit rail.
    IF p_destination <> 'internal_credit' THEN
      RAISE EXCEPTION 'Canadian cash-out is not authorized';
    END IF;
  ELSE
    RAISE EXCEPTION 'Unsupported merchant country';
  END IF;

  PERFORM public._ensure_merchant_balance(p_merchant_id, p_token);
  SELECT available_balance INTO v_available
    FROM public.merchant_balances
    WHERE merchant_id = p_merchant_id AND token_symbol = p_token
    FOR UPDATE;

  IF v_available IS NULL OR v_available < p_amount THEN
    RAISE EXCEPTION 'Insufficient available merchant funds';
  END IF;

  -- Row lock + conditional UPDATE prevents concurrent requests from
  -- reserving the same available funds.
  UPDATE public.merchant_balances
     SET available_balance = available_balance - p_amount,
         held_balance = held_balance + p_amount,
         updated_at = now()
   WHERE merchant_id = p_merchant_id AND token_symbol = p_token
     AND available_balance >= p_amount;
  IF NOT FOUND THEN RAISE EXCEPTION 'Insufficient available merchant funds'; END IF;

  INSERT INTO public.settlement_requests(
    merchant_id, token_symbol, requested_amount,
    destination_type, destination_details, requested_by
  ) VALUES (
    p_merchant_id, p_token, p_amount,
    p_destination, COALESCE(p_details, '{}'::jsonb), v_user
  ) RETURNING id INTO v_id;

  SELECT count(*) INTO v_disputes FROM public.disputes
    WHERE merchant_id = p_merchant_id
    AND status IN ('open','merchant_responded','admin_review');
  SELECT count(*) INTO v_flags FROM public.compliance_flags
    WHERE merchant_id = p_merchant_id AND status = 'open';

  IF p_amount > 10000 OR v_disputes > 0 OR v_flags > 0 THEN
    INSERT INTO public.compliance_flags(
      merchant_id, flag_type, severity, title, description
    ) VALUES (
      p_merchant_id, 'settlement_review', 'medium',
      'Settlement requires review',
      'Settlement ' || v_id::text || ' requires additional review'
    );
  END IF;

  INSERT INTO public.notifications(user_id, title, message, type)
    VALUES (v_user, 'Settlement requested',
      'Your settlement request is pending approval.', 'info');
  RETURN v_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_reject_settlement(
  p_id uuid, p_reason text
) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_c uuid := auth.uid();
  v_s record;
  v_release numeric;
BEGIN
  IF NOT public.has_role(v_c, 'admin') THEN RAISE EXCEPTION 'Forbidden'; END IF;
  SELECT * INTO v_s FROM public.settlement_requests WHERE id = p_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Settlement not found'; END IF;
  IF v_s.status NOT IN ('requested','in_review','approved') THEN
    RAISE EXCEPTION 'Settlement cannot be rejected from status %', v_s.status;
  END IF;

  -- After partial approval, the unapproved difference was already returned
  -- to available; only the remaining APPROVED amount is still held.
  v_release := CASE WHEN v_s.status = 'approved'
    THEN v_s.approved_amount ELSE v_s.requested_amount END;
  IF v_release IS NULL OR v_release <= 0 THEN
    RAISE EXCEPTION 'Invalid settlement reservation';
  END IF;

  UPDATE public.merchant_balances
     SET held_balance = held_balance - v_release,
         available_balance = available_balance + v_release,
         updated_at = now()
   WHERE merchant_id = v_s.merchant_id AND token_symbol = v_s.token_symbol
     AND held_balance >= v_release;
  IF NOT FOUND THEN RAISE EXCEPTION 'Insufficient held settlement balance'; END IF;

  UPDATE public.settlement_requests
     SET status = 'rejected', rejection_reason = p_reason,
         reviewed_by = v_c, reviewed_at = now()
   WHERE id = p_id;

  INSERT INTO public.notifications(user_id, title, message, type)
    SELECT m.owner_user_id, 'Settlement rejected',
      COALESCE(p_reason, 'Your settlement was rejected.'), 'warning'
    FROM public.merchants m WHERE m.id = v_s.merchant_id;

  INSERT INTO public.admin_audit_logs(admin_user_id, action, target_table, target_id, details)
    VALUES (v_c, 'reject_settlement', 'settlement_requests', p_id,
      jsonb_build_object('release_amount', v_release, 'reason', p_reason));
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_mark_settlement_paid(
  p_id uuid, p_reference text, p_notes text
) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_c uuid := auth.uid();
  v_s record;
  v_amt numeric;
BEGIN
  IF NOT public.has_role(v_c, 'admin') THEN RAISE EXCEPTION 'Forbidden'; END IF;
  IF p_reference IS NULL OR length(trim(p_reference)) < 6 THEN
    RAISE EXCEPTION 'Verified external payment reference required';
  END IF;

  SELECT * INTO v_s FROM public.settlement_requests WHERE id = p_id FOR UPDATE;
  IF NOT FOUND OR v_s.status <> 'approved' THEN
    RAISE EXCEPTION 'Settlement must be approved before payout';
  END IF;
  v_amt := v_s.approved_amount;
  IF v_amt IS NULL OR v_amt <= 0 THEN RAISE EXCEPTION 'Invalid approved amount'; END IF;

  -- Refuse to mark external payout as paid without the reserved value.
  UPDATE public.merchant_balances
     SET held_balance = held_balance - v_amt, updated_at = now()
   WHERE merchant_id = v_s.merchant_id AND token_symbol = v_s.token_symbol
     AND held_balance >= v_amt;
  IF NOT FOUND THEN RAISE EXCEPTION 'Insufficient held settlement balance'; END IF;

  UPDATE public.settlement_requests
     SET status = 'paid', payment_reference = p_reference,
         compliance_notes = COALESCE(p_notes, compliance_notes),
         paid_by = v_c, paid_at = now()
    WHERE id = p_id;

  INSERT INTO public.notifications(user_id, title, message, type)
    SELECT m.owner_user_id, 'Settlement paid',
      'Settlement of ' || v_amt || ' ' || v_s.token_symbol::text || ' recorded.', 'success'
      FROM public.merchants m WHERE m.id = v_s.merchant_id;

  INSERT INTO public.admin_audit_logs(admin_user_id, action, target_table, target_id, details)
    VALUES (v_c, 'mark_settlement_paid', 'settlement_requests', p_id,
      jsonb_build_object('reference', p_reference, 'amount', v_amt));
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_hold_merchant_balance(
  p_merchant_id uuid, p_token public.token_symbol, p_amount numeric, p_reason text
) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE v_c uuid := auth.uid();
BEGIN
  IF NOT public.has_role(v_c, 'admin') THEN RAISE EXCEPTION 'Forbidden'; END IF;
  IF p_amount IS NULL OR p_amount <= 0 THEN RAISE EXCEPTION 'Invalid hold amount'; END IF;
  PERFORM public._ensure_merchant_balance(p_merchant_id, p_token);

  UPDATE public.merchant_balances
     SET available_balance = available_balance - p_amount,
         held_balance = held_balance + p_amount,
         updated_at = now()
    WHERE merchant_id = p_merchant_id AND token_symbol = p_token
      AND available_balance >= p_amount;
  IF NOT FOUND THEN RAISE EXCEPTION 'Insufficient available balance to hold'; END IF;

  INSERT INTO public.notifications(user_id, title, message, type)
    SELECT m.owner_user_id, 'Balance placed on hold',
      COALESCE(p_reason, 'Admin placed balance on hold.'), 'warning'
    FROM public.merchants m WHERE m.id = p_merchant_id;

  INSERT INTO public.admin_audit_logs(admin_user_id, action, target_table, target_id, details)
    VALUES (v_c, 'hold_merchant_balance', 'merchant_balances', p_merchant_id,
      jsonb_build_object('token', p_token, 'amount', p_amount, 'reason', p_reason));
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_release_merchant_balance(
  p_merchant_id uuid, p_token public.token_symbol, p_amount numeric, p_reason text
) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_c uuid := auth.uid();
  v_held numeric;
  v_reserved numeric;
BEGIN
  IF NOT public.has_role(v_c, 'admin') THEN RAISE EXCEPTION 'Forbidden'; END IF;
  IF p_amount IS NULL OR p_amount <= 0 THEN RAISE EXCEPTION 'Invalid release amount'; END IF;

  SELECT held_balance INTO v_held
    FROM public.merchant_balances
    WHERE merchant_id = p_merchant_id AND token_symbol = p_token
    FOR UPDATE;
  IF v_held IS NULL OR v_held < p_amount THEN
    RAISE EXCEPTION 'Insufficient held balance';
  END IF;

  SELECT COALESCE(sum(
      CASE WHEN status = 'approved' THEN approved_amount ELSE requested_amount END
    ), 0)
    INTO v_reserved
    FROM public.settlement_requests
   WHERE merchant_id = p_merchant_id AND token_symbol = p_token
     AND status IN ('requested', 'in_review', 'approved');

  IF v_held - p_amount < v_reserved THEN
    RAISE EXCEPTION 'Reserved settlement funds cannot be released';
  END IF;

  UPDATE public.merchant_balances
     SET held_balance = held_balance - p_amount,
         available_balance = available_balance + p_amount,
         updated_at = now()
   WHERE merchant_id = p_merchant_id AND token_symbol = p_token
     AND held_balance >= p_amount;

  INSERT INTO public.notifications(user_id, title, message, type)
    SELECT m.owner_user_id, 'Balance released',
      COALESCE(p_reason, 'Administrative hold released.'), 'success'
    FROM public.merchants m WHERE m.id = p_merchant_id;

  INSERT INTO public.admin_audit_logs(admin_user_id, action, target_table, target_id, details)
    VALUES (v_c, 'release_merchant_balance', 'merchant_balances', p_merchant_id,
      jsonb_build_object('token', p_token, 'amount', p_amount, 'reason', p_reason));
END;
$$;

-- A later admin review must not reset a paid/approved/rejected settlement
-- back to in_review; that could allow a second payout through state replay.
CREATE OR REPLACE FUNCTION public.admin_review_settlement(
  p_id uuid, p_notes text
) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_c uuid := auth.uid();
  v_s record;
BEGIN
  IF NOT public.has_role(v_c, 'admin') THEN RAISE EXCEPTION 'Forbidden'; END IF;
  SELECT * INTO v_s FROM public.settlement_requests WHERE id = p_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Settlement not found'; END IF;
  IF v_s.status NOT IN ('requested', 'in_review') THEN
    RAISE EXCEPTION 'Settlement cannot be reviewed from status %', v_s.status;
  END IF;
  UPDATE public.settlement_requests
     SET status = 'in_review', compliance_notes = p_notes,
         reviewed_by = v_c, reviewed_at = now()
    WHERE id = p_id;

  INSERT INTO public.notifications(user_id, title, message, type)
    SELECT m.owner_user_id, 'Settlement in review',
      'Your settlement is under compliance review.', 'info'
    FROM public.merchants m WHERE m.id = v_s.merchant_id;

  INSERT INTO public.admin_audit_logs(admin_user_id, action, target_table, target_id, details)
    VALUES (v_c, 'review_settlement', 'settlement_requests', p_id,
      jsonb_build_object('notes', p_notes));
END;
$$;

-- One external payout reference must never mark multiple settlements paid.
-- If historic duplicates exist, stop and reconcile; never silently delete.
CREATE UNIQUE INDEX IF NOT EXISTS uq_cct_settlement_payment_reference
  ON public.settlement_requests (payment_reference)
  WHERE payment_reference IS NOT NULL;

-- Restrict privileged settlement RPC entry points. Business actions require
-- caller identity + server-side ownership/admin role in each function body.
REVOKE ALL ON FUNCTION public.request_settlement(
  uuid, public.token_symbol, numeric, public.settlement_destination, jsonb
) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.request_settlement(
  uuid, public.token_symbol, numeric, public.settlement_destination, jsonb
) TO authenticated, service_role;
REVOKE ALL ON FUNCTION public.admin_review_settlement(uuid, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.admin_reject_settlement(uuid, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.admin_mark_settlement_paid(uuid, text, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.admin_hold_merchant_balance(uuid, public.token_symbol, numeric, text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.admin_release_merchant_balance(uuid, public.token_symbol, numeric, text) FROM PUBLIC, anon;
