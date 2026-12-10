-- Transaction quotes: server-authored, owner-bound, expiring and single-use.
-- No financial setting is seeded here. Missing fee/TTL policy fails closed.
-- Non-zero platform fees remain blocked until an approved fee-settlement ledger exists.

CREATE TABLE public.transaction_quotes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id),
  intent text NOT NULL CHECK (intent IN ('convert','pay')),
  product_id uuid REFERENCES public.products(id),
  merchant_id uuid REFERENCES public.merchants(id),
  quantity integer,
  debit_token public.token_symbol NOT NULL,
  credit_token public.token_symbol NOT NULL,
  debit_amount numeric NOT NULL CHECK (debit_amount > 0),
  credit_amount numeric NOT NULL CHECK (credit_amount > 0),
  rate numeric NOT NULL CHECK (rate > 0),
  fee numeric NOT NULL CHECK (fee >= 0),
  fee_token public.token_symbol NOT NULL,
  created_at timestamptz NOT NULL,
  expires_at timestamptz NOT NULL,
  consumed_at timestamptz,
  CHECK (expires_at > created_at),
  CHECK (consumed_at IS NULL OR consumed_at >= created_at),
  CHECK (
    (intent = 'convert' AND product_id IS NULL AND merchant_id IS NULL
      AND quantity IS NULL AND debit_token = 'CCT' AND credit_token = 'CCPT')
    OR
    (intent = 'pay' AND product_id IS NOT NULL AND merchant_id IS NOT NULL
      AND quantity BETWEEN 1 AND 25 AND debit_token = credit_token)
  )
);

CREATE INDEX transaction_quotes_user_created_idx
  ON public.transaction_quotes(user_id, created_at DESC);

ALTER TABLE public.transaction_quotes ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.transaction_quotes FROM PUBLIC, anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.issue_transaction_quote(
  p_intent text,
  p_amount numeric DEFAULT NULL,
  p_product_id uuid DEFAULT NULL,
  p_quantity integer DEFAULT 1
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user uuid := auth.uid();
  v_kyc record;
  v_product record;
  v_merchant record;
  v_rate numeric;
  v_fee numeric;
  v_ttl numeric;
  v_enabled boolean;
  v_token public.token_symbol;
  v_debit numeric;
  v_credit numeric;
  v_created timestamptz := clock_timestamp();
  v_expires timestamptz;
  v_quote public.transaction_quotes;
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  IF p_intent NOT IN ('convert','pay') THEN RAISE EXCEPTION 'Unsupported quote intent'; END IF;

  SELECT status, risk_level INTO v_kyc
    FROM public.kyc_cases
   WHERE user_id = v_user
   ORDER BY created_at DESC LIMIT 1;
  IF v_kyc IS NULL OR v_kyc.status <> 'approved'
     OR v_kyc.risk_level IN ('high','blocked') THEN
    RAISE EXCEPTION 'Compliance approval required before quoting';
  END IF;

  SELECT CASE WHEN jsonb_typeof(value) = 'number' THEN (value::text)::numeric END
    INTO v_ttl
    FROM public.app_settings
   WHERE key = 'transaction_quote_ttl_seconds';
  IF v_ttl IS NULL OR v_ttl <= 0 OR trunc(v_ttl) <> v_ttl THEN
    RAISE EXCEPTION 'Transaction quote TTL is not configured';
  END IF;
  v_expires := v_created + v_ttl * interval '1 second';

  IF p_intent = 'convert' THEN
    IF p_product_id IS NOT NULL OR p_amount IS NULL OR p_amount <= 0
       OR round(p_amount,4) <> p_amount OR p_amount > 1000000 THEN
      RAISE EXCEPTION 'Invalid conversion quote request';
    END IF;

    SELECT (value::text)::boolean INTO v_enabled
      FROM public.app_settings WHERE key = 'ccpt_conversion_enabled';
    IF v_enabled IS DISTINCT FROM true THEN RAISE EXCEPTION 'Conversion temporarily unavailable'; END IF;

    SELECT CASE WHEN jsonb_typeof(value) = 'number' THEN (value::text)::numeric END
      INTO v_rate
      FROM public.app_settings WHERE key = 'cct_to_ccpt_rate';
    IF v_rate IS NULL OR v_rate <= 0 THEN RAISE EXCEPTION 'Conversion rate not configured'; END IF;

    SELECT CASE WHEN jsonb_typeof(value) = 'number' THEN (value::text)::numeric END
      INTO v_fee
      FROM public.app_settings WHERE key = 'transaction_quote_conversion_fee';
    IF v_fee IS NULL OR v_fee < 0 THEN RAISE EXCEPTION 'Conversion fee policy not configured'; END IF;
    IF v_fee <> 0 THEN
      RAISE EXCEPTION 'Non-zero conversion fee settlement is not approved';
    END IF;

    v_token := 'CCT';
    v_debit := p_amount;
    v_credit := round(p_amount * v_rate, 4);

    INSERT INTO public.transaction_quotes(
      user_id,intent,product_id,merchant_id,quantity,
      debit_token,credit_token,debit_amount,credit_amount,rate,fee,fee_token,
      created_at,expires_at
    ) VALUES (
      v_user,'convert',NULL,NULL,NULL,
      'CCT','CCPT',v_debit,v_credit,v_rate,v_fee,'CCT',
      v_created,v_expires
    ) RETURNING * INTO v_quote;
  ELSE
    IF p_amount IS NOT NULL OR p_product_id IS NULL
       OR p_quantity IS NULL OR p_quantity NOT BETWEEN 1 AND 25 THEN
      RAISE EXCEPTION 'Invalid payment quote request';
    END IF;

    SELECT * INTO v_product FROM public.products
     WHERE id = p_product_id AND active = true;
    IF NOT FOUND OR v_product.price_cct IS NULL OR v_product.price_cct <= 0 THEN
      RAISE EXCEPTION 'Product not available';
    END IF;

    SELECT * INTO v_merchant FROM public.merchants
     WHERE id = v_product.merchant_id AND status = 'approved';
    IF NOT FOUND OR v_merchant.risk_level IN ('high','blocked') THEN
      RAISE EXCEPTION 'Merchant not available';
    END IF;
    IF v_merchant.owner_user_id = v_user THEN RAISE EXCEPTION 'Self-payment is not supported'; END IF;

    CASE v_merchant.country::text
      WHEN 'CA' THEN v_token := 'CCT';
      WHEN 'CU' THEN
        IF NOT COALESCE(v_merchant.cuba_redemption_allowed,false) THEN
          RAISE EXCEPTION 'Cuban merchant is not approved';
        END IF;
        v_token := 'CCPT';
      ELSE RAISE EXCEPTION 'Unsupported merchant country';
    END CASE;

    SELECT CASE WHEN jsonb_typeof(value) = 'number' THEN (value::text)::numeric END
      INTO v_fee
      FROM public.app_settings WHERE key = 'transaction_quote_marketplace_fee';
    IF v_fee IS NULL OR v_fee < 0 THEN RAISE EXCEPTION 'Marketplace fee policy not configured'; END IF;
    IF v_fee <> 0 THEN
      RAISE EXCEPTION 'Non-zero marketplace fee settlement is not approved';
    END IF;

    v_rate := 1; -- identity ratio: debit and merchant credit use the same token.
    v_debit := round(v_product.price_cct * p_quantity,4);
    v_credit := v_debit;

    INSERT INTO public.transaction_quotes(
      user_id,intent,product_id,merchant_id,quantity,
      debit_token,credit_token,debit_amount,credit_amount,rate,fee,fee_token,
      created_at,expires_at
    ) VALUES (
      v_user,'pay',v_product.id,v_merchant.id,p_quantity,
      v_token,v_token,v_debit,v_credit,v_rate,v_fee,v_token,
      v_created,v_expires
    ) RETURNING * INTO v_quote;
  END IF;

  RETURN jsonb_build_object(
    'quote_id',v_quote.id,
    'intent',v_quote.intent,
    'product_id',v_quote.product_id,
    'merchant_id',v_quote.merchant_id,
    'quantity',v_quote.quantity,
    'debit_token',v_quote.debit_token,
    'credit_token',v_quote.credit_token,
    'debit_amount',v_quote.debit_amount,
    'credit_amount',v_quote.credit_amount,
    'rate',v_quote.rate,
    'fee',v_quote.fee,
    'fee_token',v_quote.fee_token,
    'created_at',v_quote.created_at,
    'expires_at',v_quote.expires_at
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.execute_transaction_quote(p_quote_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user uuid := auth.uid();
  q public.transaction_quotes;
  v_rate numeric;
  v_fee numeric;
  v_product record;
  v_merchant record;
  v_token public.token_symbol;
  v_total numeric;
  v_result uuid;
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  IF p_quote_id IS NULL THEN RAISE EXCEPTION 'Quote required'; END IF;

  SELECT * INTO q FROM public.transaction_quotes
   WHERE id = p_quote_id
   FOR UPDATE;
  IF NOT FOUND OR q.user_id <> v_user THEN RAISE EXCEPTION 'Quote not found'; END IF;
  IF q.consumed_at IS NOT NULL THEN RAISE EXCEPTION 'Quote already consumed'; END IF;
  IF clock_timestamp() >= q.expires_at THEN RAISE EXCEPTION 'Quote expired'; END IF;

  IF q.intent = 'convert' THEN
    SELECT CASE WHEN jsonb_typeof(value) = 'number' THEN (value::text)::numeric END
      INTO v_rate FROM public.app_settings WHERE key = 'cct_to_ccpt_rate';
    SELECT CASE WHEN jsonb_typeof(value) = 'number' THEN (value::text)::numeric END
      INTO v_fee FROM public.app_settings WHERE key = 'transaction_quote_conversion_fee';

    IF v_rate IS NULL OR v_rate <= 0 OR v_fee IS NULL OR v_fee <> 0
       OR v_rate IS DISTINCT FROM q.rate OR v_fee IS DISTINCT FROM q.fee
       OR round(q.debit_amount * v_rate,4) IS DISTINCT FROM q.credit_amount
       OR q.debit_token <> 'CCT' OR q.credit_token <> 'CCPT' THEN
      RAISE EXCEPTION 'Quote terms are no longer valid';
    END IF;

    v_result := public.convert_cct_to_ccpt(q.debit_amount, 'quote:' || q.id::text);
  ELSIF q.intent = 'pay' THEN
    SELECT * INTO v_product FROM public.products
     WHERE id = q.product_id AND active = true;
    IF NOT FOUND THEN RAISE EXCEPTION 'Quote terms are no longer valid'; END IF;

    SELECT * INTO v_merchant FROM public.merchants
     WHERE id = v_product.merchant_id AND status = 'approved';
    IF NOT FOUND OR v_merchant.id <> q.merchant_id
       OR v_merchant.risk_level IN ('high','blocked') THEN
      RAISE EXCEPTION 'Quote terms are no longer valid';
    END IF;

    CASE v_merchant.country::text
      WHEN 'CA' THEN v_token := 'CCT';
      WHEN 'CU' THEN
        IF NOT COALESCE(v_merchant.cuba_redemption_allowed,false) THEN
          RAISE EXCEPTION 'Quote terms are no longer valid';
        END IF;
        v_token := 'CCPT';
      ELSE RAISE EXCEPTION 'Quote terms are no longer valid';
    END CASE;

    SELECT CASE WHEN jsonb_typeof(value) = 'number' THEN (value::text)::numeric END
      INTO v_fee FROM public.app_settings WHERE key = 'transaction_quote_marketplace_fee';
    v_total := round(v_product.price_cct * q.quantity,4);

    IF v_fee IS NULL OR v_fee <> 0 OR q.fee IS DISTINCT FROM v_fee
       OR q.rate <> 1 OR q.debit_token <> v_token OR q.credit_token <> v_token
       OR q.debit_amount IS DISTINCT FROM v_total
       OR q.credit_amount IS DISTINCT FROM v_total THEN
      RAISE EXCEPTION 'Quote terms are no longer valid';
    END IF;

    v_result := public.purchase_product(q.product_id,q.quantity,q.debit_token);
  ELSE
    RAISE EXCEPTION 'Unsupported quote intent';
  END IF;

  UPDATE public.transaction_quotes
     SET consumed_at = clock_timestamp()
   WHERE id = q.id AND consumed_at IS NULL;

  RETURN jsonb_build_object(
    'quote_id',q.id,
    'intent',q.intent,
    'result_id',v_result,
    'consumed',true
  );
END;
$$;

-- The quote wrapper is now the only browser-callable money-moving path.
REVOKE ALL ON FUNCTION public.convert_cct_to_ccpt(numeric,text)
  FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.purchase_product(uuid,integer,public.token_symbol)
  FROM PUBLIC, anon, authenticated, service_role;

REVOKE ALL ON FUNCTION public.issue_transaction_quote(text,numeric,uuid,integer)
  FROM PUBLIC, anon, authenticated, service_role;
REVOKE ALL ON FUNCTION public.execute_transaction_quote(uuid)
  FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.issue_transaction_quote(text,numeric,uuid,integer)
  TO authenticated;
GRANT EXECUTE ON FUNCTION public.execute_transaction_quote(uuid)
  TO authenticated;
