-- Harden Canada Coin Token -> Cuba Coin Peso Token conversion.
-- Previous security definer RPC checked only explicitly blocked risk; unverified
-- users could otherwise convert credits directly through the Data API.
-- Same-key retries serialize to give back the existing conversion and cannot
-- silently change the amount. No public trading/mainnet features are enabled.

CREATE OR REPLACE FUNCTION public.convert_cct_to_ccpt(
  p_amount numeric, p_idempotency_key text
) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user uuid := auth.uid();
  v_wallet uuid;
  v_balance numeric;
  v_rate numeric;
  v_enabled boolean;
  v_max_daily numeric;
  v_today numeric;
  v_to_amount numeric;
  v_kyc record;
  v_id uuid;
  v_existing record;
  v_decision text;
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  IF p_amount IS NULL OR p_amount <= 0 OR round(p_amount, 4) <> p_amount OR p_amount > 1000000 THEN
    RAISE EXCEPTION 'Invalid conversion amount';
  END IF;
  IF p_idempotency_key IS NULL
    OR length(p_idempotency_key) NOT BETWEEN 6 AND 128 THEN
    RAISE EXCEPTION 'Invalid idempotency key';
  END IF;

  -- Protect the DAILY USER LIMIT across different idempotency keys.
  -- Locking just user+key would allow multiple differently-keyed RPCs
  -- to read the same pre-conversion daily total concurrently.
  -- Hold this transaction-scoped user lock through balance/debit + INSERT.
  PERFORM pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended('cct-convert-user:' || v_user::text, 0)
  );

  -- Same-key retry is now serialized (alongside different user keys).
  PERFORM pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(v_user::text || ':' || p_idempotency_key, 0)
  );
  SELECT id, from_amount INTO v_existing
    FROM public.token_conversions
    WHERE user_id = v_user AND idempotency_key = p_idempotency_key;

  IF v_existing.id IS NOT NULL THEN
    IF v_existing.from_amount IS DISTINCT FROM p_amount THEN
      RAISE EXCEPTION 'Idempotency key already used for another amount';
    END IF;
    RETURN v_existing.id;
  END IF;

  SELECT status, risk_level INTO v_kyc
    FROM public.kyc_cases
    WHERE user_id = v_user ORDER BY created_at DESC LIMIT 1;
  IF v_kyc IS NULL
    OR v_kyc.status <> 'approved'
    OR v_kyc.risk_level IN ('high', 'blocked') THEN
    RAISE EXCEPTION 'Compliance approval required before conversion';
  END IF;

  SELECT (public.assess_transaction_risk(
    'convert', p_amount, 'CCT'::public.token_symbol, NULL::uuid, '{}'::jsonb
  ))->>'decision' INTO v_decision;
  IF v_decision IS DISTINCT FROM 'allow' THEN
    RAISE EXCEPTION 'Conversion requires additional security review';
  END IF;

  SELECT (value)::text::boolean INTO v_enabled
    FROM public.app_settings WHERE key = 'ccpt_conversion_enabled';
  IF v_enabled IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'Conversion temporarily unavailable';
  END IF;

  SELECT (value)::text::numeric INTO v_rate
    FROM public.app_settings WHERE key = 'cct_to_ccpt_rate';
  IF v_rate IS NULL OR v_rate <= 0 THEN
    RAISE EXCEPTION 'Conversion rate not configured';
  END IF;

  SELECT (value)::text::numeric INTO v_max_daily
    FROM public.app_settings WHERE key = 'max_daily_conversion';
  IF v_max_daily IS NULL OR v_max_daily <= 0 THEN
    RAISE EXCEPTION 'Conversion limit not configured';
  END IF;

  SELECT COALESCE(sum(from_amount), 0) INTO v_today
    FROM public.token_conversions
    WHERE user_id = v_user
      AND status IN ('pending', 'completed')
      AND created_at >= date_trunc('day', now());

  IF v_today + p_amount > v_max_daily THEN
    RAISE EXCEPTION 'Daily conversion limit exceeded';
  END IF;

  SELECT id INTO v_wallet FROM public.wallets WHERE user_id = v_user;
  IF v_wallet IS NULL THEN RAISE EXCEPTION 'Wallet not found'; END IF;

  SELECT balance INTO v_balance FROM public.wallet_balances
    WHERE wallet_id = v_wallet AND token = 'CCT'
    FOR UPDATE;
  IF v_balance IS NULL OR v_balance < p_amount THEN
    RAISE EXCEPTION 'Insufficient CCT balance';
  END IF;

  v_to_amount := round(p_amount * v_rate, 4);
  IF v_to_amount <= 0 THEN RAISE EXCEPTION 'Invalid conversion quote'; END IF;

  INSERT INTO public.wallet_balances(wallet_id, token, balance)
    VALUES (v_wallet, 'CCPT', 0)
    ON CONFLICT (wallet_id, token) DO NOTHING;

  UPDATE public.wallet_balances
    SET balance = balance - p_amount, updated_at = now()
    WHERE wallet_id = v_wallet AND token = 'CCT';

  UPDATE public.wallet_balances
    SET balance = balance + v_to_amount, updated_at = now()
    WHERE wallet_id = v_wallet AND token = 'CCPT';

  INSERT INTO public.token_conversions(
    user_id, from_token, to_token, from_amount, to_amount,
    conversion_rate, status, idempotency_key, completed_at
  )
  VALUES (
    v_user, 'CCT', 'CCPT', p_amount, v_to_amount,
    v_rate, 'completed', p_idempotency_key, now()
  ) RETURNING id INTO v_id;

  INSERT INTO public.token_transactions(wallet_id, token, amount, tx_type, memo)
    VALUES (v_wallet, 'CCT', -p_amount, 'conversion_debit', 'CCT→CCPT conversion');
  INSERT INTO public.token_transactions(wallet_id, token, amount, tx_type, memo)
    VALUES (v_wallet, 'CCPT', v_to_amount, 'conversion_credit', 'CCT→CCPT conversion');

  INSERT INTO public.notifications(user_id, title, message, type)
    VALUES (v_user, 'Conversion completed',
      'Converted ' || p_amount || ' CCT to ' || v_to_amount || ' CCPT.', 'success');

  RETURN v_id;
END;
$$;

REVOKE ALL ON FUNCTION public.convert_cct_to_ccpt(numeric, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.convert_cct_to_ccpt(numeric, text)
  TO authenticated, service_role;
