
-- enum for payment status
DO $$ BEGIN
  CREATE TYPE solana_payment_status AS ENUM ('pending','detected','confirmed','expired','failed');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- extend merchants with solana wallet fields
ALTER TABLE public.merchants
  ADD COLUMN IF NOT EXISTS solana_wallet_address text,
  ADD COLUMN IF NOT EXISTS solana_wallet_verified boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS solana_wallet_verified_at timestamptz;

-- payment requests table
CREATE TABLE IF NOT EXISTS public.solana_payment_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL,
  user_id uuid NOT NULL,
  merchant_id uuid NOT NULL,
  token_symbol token_symbol NOT NULL,
  amount numeric NOT NULL,
  recipient_address text NOT NULL,
  mint_address text,
  reference_key text NOT NULL UNIQUE,
  solana_pay_url text NOT NULL,
  status solana_payment_status NOT NULL DEFAULT 'pending',
  signature text,
  network text NOT NULL DEFAULT 'devnet',
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '30 minutes'),
  created_at timestamptz NOT NULL DEFAULT now(),
  detected_at timestamptz,
  confirmed_at timestamptz
);

CREATE INDEX IF NOT EXISTS idx_spr_order ON public.solana_payment_requests(order_id);
CREATE INDEX IF NOT EXISTS idx_spr_user ON public.solana_payment_requests(user_id);
CREATE INDEX IF NOT EXISTS idx_spr_status ON public.solana_payment_requests(status);

ALTER TABLE public.solana_payment_requests ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "view own payment requests" ON public.solana_payment_requests;
CREATE POLICY "view own payment requests" ON public.solana_payment_requests
  FOR SELECT USING (
    user_id = auth.uid()
    OR EXISTS (SELECT 1 FROM merchants m WHERE m.id = solana_payment_requests.merchant_id AND m.owner_user_id = auth.uid())
    OR has_role(auth.uid(), 'admin'::app_role)
  );

DROP POLICY IF EXISTS "create own payment requests" ON public.solana_payment_requests;
CREATE POLICY "create own payment requests" ON public.solana_payment_requests
  FOR INSERT WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "admins manage payment requests" ON public.solana_payment_requests;
CREATE POLICY "admins manage payment requests" ON public.solana_payment_requests
  FOR ALL USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

-- create payment request RPC: amount/token come from order, never trusted input
CREATE OR REPLACE FUNCTION public.create_solana_payment_request(
  p_order_id uuid,
  p_reference text,
  p_solana_pay_url text,
  p_recipient text,
  p_mint text,
  p_token token_symbol,
  p_amount numeric
) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_order orders;
  v_id uuid;
BEGIN
  SELECT * INTO v_order FROM orders WHERE id = p_order_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'Order not found'; END IF;
  IF v_order.customer_user_id <> auth.uid() THEN RAISE EXCEPTION 'Forbidden'; END IF;
  IF v_order.status NOT IN ('pending') THEN RAISE EXCEPTION 'Order not payable'; END IF;
  IF abs(p_amount - v_order.total_cct) > 0.000001 THEN RAISE EXCEPTION 'Amount mismatch'; END IF;

  INSERT INTO solana_payment_requests(
    order_id, user_id, merchant_id, token_symbol, amount,
    recipient_address, mint_address, reference_key, solana_pay_url
  ) VALUES (
    p_order_id, auth.uid(), v_order.merchant_id, p_token, p_amount,
    p_recipient, p_mint, p_reference, p_solana_pay_url
  ) RETURNING id INTO v_id;

  RETURN v_id;
END $$;

-- admin confirm with signature
CREATE OR REPLACE FUNCTION public.admin_confirm_solana_payment(
  p_request_id uuid,
  p_signature text,
  p_override_expiry boolean DEFAULT false
) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_req solana_payment_requests;
  v_explorer text;
BEGIN
  IF NOT has_role(auth.uid(), 'admin'::app_role) THEN RAISE EXCEPTION 'Forbidden'; END IF;
  SELECT * INTO v_req FROM solana_payment_requests WHERE id = p_request_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Not found'; END IF;
  IF v_req.status = 'confirmed' THEN RAISE EXCEPTION 'Already confirmed'; END IF;
  IF v_req.expires_at < now() AND NOT p_override_expiry THEN RAISE EXCEPTION 'Expired'; END IF;

  v_explorer := 'https://explorer.solana.com/tx/' || p_signature || '?cluster=' || v_req.network;

  UPDATE solana_payment_requests
    SET status='confirmed', signature=p_signature, confirmed_at=now(), detected_at=COALESCE(detected_at, now())
    WHERE id = p_request_id;

  UPDATE orders SET status='paid', updated_at=now() WHERE id = v_req.order_id;

  INSERT INTO solana_transactions(
    user_id, token_symbol, signature, transaction_type, amount,
    from_address, to_address, status, explorer_url, metadata, confirmed_at
  ) VALUES (
    v_req.user_id, v_req.token_symbol, p_signature, 'payment', v_req.amount,
    NULL, v_req.recipient_address, 'confirmed', v_explorer,
    jsonb_build_object('order_id', v_req.order_id, 'payment_request_id', v_req.id), now()
  );

  INSERT INTO notifications(user_id, type, title, message)
  VALUES (v_req.user_id, 'success', 'Solana payment confirmed',
          'Your devnet Solana Pay transaction has been confirmed.');

  INSERT INTO admin_audit_logs(admin_user_id, action, target_table, target_id, details)
  VALUES (auth.uid(), 'solana_pay_confirm', 'solana_payment_requests', p_request_id,
          jsonb_build_object('signature', p_signature, 'order_id', v_req.order_id));
END $$;

-- admin mark failed/expired
CREATE OR REPLACE FUNCTION public.admin_mark_solana_payment(
  p_request_id uuid,
  p_status solana_payment_status,
  p_notes text DEFAULT NULL
) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT has_role(auth.uid(), 'admin'::app_role) THEN RAISE EXCEPTION 'Forbidden'; END IF;
  IF p_status NOT IN ('failed','expired','pending') THEN RAISE EXCEPTION 'Invalid status'; END IF;
  UPDATE solana_payment_requests SET status = p_status WHERE id = p_request_id;
  INSERT INTO admin_audit_logs(admin_user_id, action, target_table, target_id, details)
  VALUES (auth.uid(), 'solana_pay_mark_'||p_status::text, 'solana_payment_requests', p_request_id,
          jsonb_build_object('notes', p_notes));
END $$;

-- merchant update solana wallet
CREATE OR REPLACE FUNCTION public.merchant_set_solana_wallet(
  p_merchant_id uuid,
  p_address text
) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM merchants WHERE id = p_merchant_id AND owner_user_id = auth.uid()) THEN
    RAISE EXCEPTION 'Forbidden';
  END IF;
  UPDATE merchants
    SET solana_wallet_address = p_address,
        solana_wallet_verified = false,
        solana_wallet_verified_at = NULL,
        updated_at = now()
    WHERE id = p_merchant_id;
END $$;
