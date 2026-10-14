-- Harden the backend money-moving purchase RPC.
--
-- SECURITY: browser country/token selection is advisory only. The database
-- decides CCT (Canada) versus CCPT (Cuba), verifies KYC/risk, and debits funds
-- atomically. Do NOT grant users direct ledger/balance mutation rights.
--
-- IMPORTANT: apply as part of the controlled migration rollout. This does
-- not itself enable deposits, public trading, mainnet, or payouts.

-- Historical two-argument overload bypasses the modern token/country checks.
-- Dropping an unused overload deliberately fails if a DB dependency requires it.
DROP FUNCTION IF EXISTS public.purchase_product(uuid, integer);

CREATE OR REPLACE FUNCTION public.purchase_product(
  p_product_id uuid,
  p_quantity integer DEFAULT 1,
  p_token public.token_symbol DEFAULT 'CCT'::public.token_symbol
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user uuid := auth.uid();
  v_product record;
  v_merchant record;
  v_kyc record;
  v_wallet_id uuid;
  v_mw uuid;
  v_balance numeric;
  v_total numeric;
  v_order_id uuid;
  v_token public.token_symbol;
  v_decision text;
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  IF p_product_id IS NULL OR p_quantity IS NULL OR p_quantity NOT BETWEEN 1 AND 25 THEN
    RAISE EXCEPTION 'Invalid order quantity';
  END IF;

  SELECT status, risk_level INTO v_kyc
    FROM public.kyc_cases
    WHERE user_id = v_user
    ORDER BY created_at DESC
    LIMIT 1;

  -- KYC approval cannot be bypassed with a direct Supabase Data API call.
  IF v_kyc IS NULL
    OR v_kyc.status <> 'approved'
    OR v_kyc.risk_level IN ('blocked', 'high') THEN
    RAISE EXCEPTION 'Identity/compliance review required before checkout';
  END IF;

  SELECT * INTO v_product
    FROM public.products
    WHERE id = p_product_id AND active = true;
  IF NOT FOUND THEN RAISE EXCEPTION 'Product not available'; END IF;

  SELECT * INTO v_merchant
    FROM public.merchants
    WHERE id = v_product.merchant_id AND status = 'approved';
  IF NOT FOUND THEN RAISE EXCEPTION 'Merchant not available'; END IF;
  IF v_merchant.risk_level IN ('high', 'blocked') THEN
    RAISE EXCEPTION 'Merchant under compliance review';
  END IF;
  IF v_merchant.owner_user_id = v_user THEN
    RAISE EXCEPTION 'Self-payment is not supported';
  END IF;

  CASE v_merchant.country::text
    WHEN 'CU' THEN
      IF NOT COALESCE(v_merchant.cuba_redemption_allowed, false) THEN
        RAISE EXCEPTION 'Cuban merchant is not approved';
      END IF;
      v_token := 'CCPT';
    WHEN 'CA' THEN
      v_token := 'CCT';
    ELSE
      RAISE EXCEPTION 'Unsupported merchant country';
  END CASE;

  IF p_token IS DISTINCT FROM v_token THEN
    RAISE EXCEPTION 'Payment token does not match merchant country';
  END IF;

  IF v_product.price_cct IS NULL OR v_product.price_cct <= 0 THEN
    RAISE EXCEPTION 'Invalid product price';
  END IF;
  v_total := v_product.price_cct * p_quantity;
  IF v_total <= 0 OR v_total > 1000000 THEN
    RAISE EXCEPTION 'Transaction requires manual review';
  END IF;

  -- Assess risk again INSIDE the trusted transaction. The user-controlled
  -- UI assessment is never authority. Without verified step-up/OTP binding,
  -- step_up/manual_review/block decisions must all fail closed.
  SELECT (public.assess_transaction_risk(
    'pay', v_total, v_token, p_product_id, '{}'::jsonb
  ))->>'decision' INTO v_decision;

  IF v_decision IS DISTINCT FROM 'allow' THEN
    RAISE EXCEPTION 'Transaction requires additional security review';
  END IF;

  SELECT id INTO v_wallet_id FROM public.wallets WHERE user_id = v_user;
  IF v_wallet_id IS NULL THEN RAISE EXCEPTION 'Wallet not found'; END IF;

  SELECT balance INTO v_balance
    FROM public.wallet_balances
    WHERE wallet_id = v_wallet_id AND token = v_token
    FOR UPDATE;

  IF v_balance IS NULL OR v_balance < v_total THEN
    RAISE EXCEPTION 'Insufficient % balance', v_token;
  END IF;

  UPDATE public.wallet_balances
     SET balance = balance - v_total, updated_at = now()
     WHERE wallet_id = v_wallet_id AND token = v_token;

  INSERT INTO public.orders(customer_user_id, merchant_id, total_cct, status)
    VALUES (v_user, v_merchant.id, v_total, 'paid')
    RETURNING id INTO v_order_id;

  INSERT INTO public.order_items(order_id, product_id, quantity, unit_price_cct)
    VALUES (v_order_id, v_product.id, p_quantity, v_product.price_cct);

  INSERT INTO public.token_transactions(wallet_id, token, amount, tx_type, related_order_id, memo)
    VALUES (v_wallet_id, v_token, -v_total, 'marketplace_spend', v_order_id, v_product.title);

  SELECT id INTO v_mw
    FROM public.wallets
    WHERE user_id = v_merchant.owner_user_id;

  -- Fail the ENTIRE atomic payment rather than minting merchant available
  -- funds when the merchant owner has no wallet. Silently skipping the
  -- seller journal entry would leave buyer debited without seller credit.
  IF v_mw IS NULL THEN
    RAISE EXCEPTION 'Merchant wallet missing; reconcile before checkout';
  END IF;

  INSERT INTO public.wallet_balances(wallet_id, token, balance)
    VALUES (v_mw, v_token, 0)
    ON CONFLICT (wallet_id, token) DO NOTHING;

  UPDATE public.wallet_balances
     SET balance = balance + v_total, updated_at = now()
   WHERE wallet_id = v_mw AND token = v_token;

  INSERT INTO public.token_transactions(wallet_id, token, amount, tx_type, related_order_id, memo)
    VALUES (v_mw, v_token, v_total, 'merchant_settlement', v_order_id, v_product.title);

  PERFORM public._ensure_merchant_balance(v_merchant.id, v_token);
  UPDATE public.merchant_balances
     SET available_balance = available_balance + v_total,
         lifetime_volume = lifetime_volume + v_total,
         updated_at = now()
     WHERE merchant_id = v_merchant.id AND token_symbol = v_token;

  RETURN v_order_id;
END;
$$;

-- Postgres grants EXECUTE to PUBLIC by default when a function is replaced.
-- Restrict this privileged definer RPC to authenticated callers.
REVOKE ALL ON FUNCTION public.purchase_product(uuid, integer, public.token_symbol)
  FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.purchase_product(uuid, integer, public.token_symbol)
  TO authenticated, service_role;
