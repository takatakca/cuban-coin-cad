-- Harden closed-loop refund permissions and accounting.
-- The earlier merchant UPDATE RLS policy allowed updating any refunds column.
-- RLS row filters alone do not prohibit altering status/amount/merchant IDs.
-- Privileged refund approval must stay atomic and backed by actual merchant
-- funds, not the old GREATEST(0, merchant_balance - amount) shortfall mask.

REVOKE INSERT, UPDATE ON public.refunds FROM PUBLIC, anon, authenticated;
-- Merchant/customer views still work through existing SELECT privileges/RLS.
-- A merchant can respond, but cannot directly rewrite amount or status.
GRANT UPDATE (merchant_notes) ON public.refunds TO authenticated;

CREATE OR REPLACE FUNCTION public.approve_refund(
  p_refund_id uuid, p_admin_notes text
) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$
DECLARE
  v_caller uuid := auth.uid();
  v_r record;
  v_order record;
  v_customer_wallet uuid;
  v_merchant_wallet uuid;
  v_customer_balance numeric;
  v_merchant_balance numeric;
  v_available numeric;
  v_original_token public.token_symbol;
BEGIN
  IF NOT public.has_role(v_caller, 'admin') THEN RAISE EXCEPTION 'Forbidden'; END IF;

  SELECT * INTO v_r FROM public.refunds WHERE id = p_refund_id FOR UPDATE;
  IF NOT FOUND OR v_r.status <> 'requested' THEN
    RAISE EXCEPTION 'Refund not found or already processed';
  END IF;
  IF v_r.amount IS NULL OR v_r.amount <= 0 THEN
    RAISE EXCEPTION 'Invalid refund amount';
  END IF;

  SELECT * INTO v_order FROM public.orders WHERE id = v_r.order_id FOR UPDATE;
  IF NOT FOUND OR v_order.status NOT IN ('paid','fulfilled')
    OR v_order.customer_user_id <> v_r.user_id
    OR v_order.merchant_id <> v_r.merchant_id
    OR v_r.amount > v_order.total_cct THEN
    RAISE EXCEPTION 'Refund details do not match an eligible order';
  END IF;

  SELECT id INTO v_customer_wallet
    FROM public.wallets WHERE user_id = v_r.user_id;
  SELECT w.id INTO v_merchant_wallet
    FROM public.wallets w
    JOIN public.merchants m ON m.owner_user_id = w.user_id
    WHERE m.id = v_r.merchant_id;

  IF v_customer_wallet IS NULL OR v_merchant_wallet IS NULL THEN
    RAISE EXCEPTION 'Wallet reconciliation required before refund';
  END IF;

  -- Verify refund currency against the ORIGINAL buyer debit, not a
  -- customer-editable refund request token field.
  SELECT tt.token INTO v_original_token
    FROM public.token_transactions tt
    WHERE tt.related_order_id = v_order.id
      AND tt.wallet_id = v_customer_wallet
      AND tt.tx_type = 'marketplace_spend'
    ORDER BY tt.created_at DESC LIMIT 1;
  IF v_original_token IS NULL OR v_original_token <> v_r.token_symbol THEN
    RAISE EXCEPTION 'Refund token does not match original payment';
  END IF;

  SELECT available_balance INTO v_available
    FROM public.merchant_balances
    WHERE merchant_id = v_r.merchant_id AND token_symbol = v_r.token_symbol
    FOR UPDATE;
  IF v_available IS NULL OR v_available < v_r.amount THEN
    RAISE EXCEPTION 'Merchant funds must be restored before refund';
  END IF;

  SELECT balance INTO v_merchant_balance
    FROM public.wallet_balances
    WHERE wallet_id = v_merchant_wallet AND token = v_r.token_symbol
    FOR UPDATE;
  IF v_merchant_balance IS NULL OR v_merchant_balance < v_r.amount THEN
    RAISE EXCEPTION 'Merchant wallet requires reconciliation before refund';
  END IF;

  INSERT INTO public.wallet_balances(wallet_id,token,balance)
    VALUES (v_customer_wallet, v_r.token_symbol, 0)
    ON CONFLICT (wallet_id,token) DO NOTHING;

  SELECT balance INTO v_customer_balance
    FROM public.wallet_balances
    WHERE wallet_id = v_customer_wallet AND token = v_r.token_symbol
    FOR UPDATE;
  IF v_customer_balance IS NULL THEN
    RAISE EXCEPTION 'Customer wallet balance missing';
  END IF;

  UPDATE public.merchant_balances
     SET available_balance = available_balance - v_r.amount,
         updated_at = now()
   WHERE merchant_id = v_r.merchant_id AND token_symbol = v_r.token_symbol
     AND available_balance >= v_r.amount;
  IF NOT FOUND THEN RAISE EXCEPTION 'Insufficient merchant available funds'; END IF;

  UPDATE public.wallet_balances
     SET balance = balance - v_r.amount, updated_at = now()
   WHERE wallet_id = v_merchant_wallet AND token = v_r.token_symbol
     AND balance >= v_r.amount;
  IF NOT FOUND THEN RAISE EXCEPTION 'Insufficient merchant wallet funds'; END IF;

  UPDATE public.wallet_balances
     SET balance = balance + v_r.amount, updated_at = now()
   WHERE wallet_id = v_customer_wallet AND token = v_r.token_symbol;

  INSERT INTO public.token_transactions(wallet_id, token, amount, tx_type, related_order_id, memo)
    VALUES (v_customer_wallet, v_r.token_symbol, v_r.amount, 'refund_credit',
      v_order.id, 'Refund approved');
  INSERT INTO public.token_transactions(wallet_id, token, amount, tx_type, related_order_id, memo)
    VALUES (v_merchant_wallet, v_r.token_symbol, -v_r.amount, 'refund_debit',
      v_order.id, 'Refund charged to merchant');

  UPDATE public.refunds
     SET status = 'completed', reviewed_by = v_caller,
         reviewed_at = now(), completed_at = now(), admin_notes = p_admin_notes
   WHERE id = p_refund_id;

  UPDATE public.orders SET status = 'refunded', updated_at = now()
   WHERE id = v_order.id;

  INSERT INTO public.notifications(user_id, title, message, type)
    VALUES (v_r.user_id, 'Refund approved',
      'Your refund of ' || v_r.amount || ' ' || v_r.token_symbol || ' was credited.', 'success');

  INSERT INTO public.admin_audit_logs(admin_user_id, action, target_table, target_id, details)
    VALUES (v_caller, 'approve_refund', 'refunds', p_refund_id,
      jsonb_build_object('order_id', v_order.id, 'amount', v_r.amount, 'token', v_r.token_symbol));
END;
$$;

REVOKE ALL ON FUNCTION public.approve_refund(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.approve_refund(uuid, text)
  TO authenticated, service_role;

-- On deployment, explicitly test: direct unauthenticated/merchant
-- INSERT(status='completed') and UPDATE(status/amount) fail; verified
-- merchant_notes update succeeds; insufficient merchant balance blocks
-- approval without crediting the customer; a second approval cannot
-- credit the same order again.
