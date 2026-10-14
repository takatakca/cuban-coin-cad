-- Serialise customer refund requests per order, prevent concurrent duplicate
-- requests and require an actual original paid order + debit token.
-- Prior request_refund checked count(*) but did not lock the order; two
-- concurrent requests could both pass before either INSERT.
--
-- Do not delete audit history to satisfy this migration. Reconcile any
-- duplicates first; a failure below is intentional and safe.

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM public.refunds
    WHERE status IN ('requested','approved','completed')
    GROUP BY order_id HAVING count(*) > 1
  ) THEN
    RAISE EXCEPTION 'Duplicate active/paid refunds require ledger reconciliation before deploying.';
  END IF;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS uq_cct_one_active_refund_per_order
  ON public.refunds (order_id)
  WHERE status IN ('requested','approved','completed');

CREATE OR REPLACE FUNCTION public.request_refund(
  p_order_id uuid, p_amount numeric, p_reason text
) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_user uuid := auth.uid();
  v_order record;
  v_wallet uuid;
  v_token public.token_symbol;
  v_id uuid;
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  IF p_order_id IS NULL OR p_amount IS NULL OR p_amount <= 0
    OR round(p_amount, 4) <> p_amount THEN
    RAISE EXCEPTION 'Invalid refund request';
  END IF;

  -- Every request/refund competes for the same order row lock. Two
  -- concurrent requests cannot both observe the order as unrefunded.
  SELECT * INTO v_order FROM public.orders
    WHERE id = p_order_id AND customer_user_id = v_user
    FOR UPDATE;
  IF NOT FOUND OR v_order.status NOT IN ('paid','fulfilled') THEN
    RAISE EXCEPTION 'Order not eligible for refund';
  END IF;
  IF p_amount > v_order.total_cct THEN
    RAISE EXCEPTION 'Refund exceeds original order amount';
  END IF;

  IF EXISTS (
    SELECT 1 FROM public.refunds
      WHERE order_id = p_order_id
        AND status IN ('requested','approved','completed')
  ) THEN
    RAISE EXCEPTION 'Refund already requested for this order';
  END IF;

  SELECT id INTO v_wallet FROM public.wallets WHERE user_id = v_user;
  IF v_wallet IS NULL THEN RAISE EXCEPTION 'Customer wallet not found'; END IF;

  SELECT token INTO v_token FROM public.token_transactions
    WHERE wallet_id = v_wallet AND related_order_id = p_order_id
      AND tx_type = 'marketplace_spend'
    ORDER BY created_at DESC LIMIT 1;

  -- Never assume CCT for a Cuban CCPT purchase if original debit absent.
  IF v_token IS NULL THEN
    RAISE EXCEPTION 'Original payment ledger requires review';
  END IF;

  INSERT INTO public.refunds(
    order_id, user_id, merchant_id, token_symbol, amount, reason, requested_by
  ) VALUES (
    p_order_id, v_user, v_order.merchant_id, v_token, p_amount, p_reason, v_user
  ) RETURNING id INTO v_id;

  INSERT INTO public.notifications(user_id,title,message,type)
    VALUES (v_user,'Refund requested',
      'Your refund request was submitted for review.','info');
  INSERT INTO public.notifications(user_id,title,message,type)
    SELECT m.owner_user_id,'Refund requested',
      'A customer requested a refund.','warning'
    FROM public.merchants m WHERE m.id = v_order.merchant_id;

  RETURN v_id;
END;
$$;

REVOKE ALL ON FUNCTION public.request_refund(uuid, numeric, text)
  FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.request_refund(uuid, numeric, text)
  TO authenticated, service_role;
