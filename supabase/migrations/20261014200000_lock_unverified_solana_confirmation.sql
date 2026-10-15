-- Closed-loop devnet: wallet signatures and on-chain payments are NOT the
-- same thing. Protect privileged verification and prohibit manual fake-paid
-- order confirmation until a real Solana RPC transaction verifier exists.
--
-- Browser clients must never self-assert wallet ownership by calling
-- mark_solana_wallet_verified directly; the server verifies the Ed25519
-- challenge before invoking that RPC using service_role.

REVOKE ALL ON FUNCTION public.mark_solana_wallet_verified(uuid,text)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.mark_solana_wallet_verified(uuid,text)
  TO service_role;

-- Browser users cannot submit arbitrary confirmed Solana transaction records.
REVOKE ALL ON FUNCTION public.record_solana_transaction(
  uuid, public.token_symbol, text, public.solana_tx_type,
  numeric, text, text, public.solana_tx_status, text, jsonb
) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_solana_transaction(
  uuid, public.token_symbol, text, public.solana_tx_type,
  numeric, text, text, public.solana_tx_status, text, jsonb
) TO service_role;

-- Historic admin_confirm_solana_payment trusts a supplied signature but
-- does not query/verify Solana devnet program ID, transfer, mint, amount,
-- recipient, reference or confirmation depth. Never allow it to mark paid.
-- Exclude both authenticated and service-role API clients for now.
REVOKE ALL ON FUNCTION public.admin_confirm_solana_payment(uuid,text,boolean)
  FROM PUBLIC, anon, authenticated, service_role;

-- Do not re-grant this endpoint until a distinct server-side verifier checks
-- chain provenance and enforces idempotency, then issues a separately scoped
-- trusted confirmation. Do not change mainnet or public-trading flags.


-- Legacy admin_mark_solana_payment allowed an authenticated admin to reset
-- any confirmed/failed payment back to pending. That can conceal a financial
-- decision or enable request-state replay. Only terminalize PENDING requests;
-- status 'detected' must first be resolved by a trusted chain verifier.
CREATE OR REPLACE FUNCTION public.admin_mark_solana_payment(
  p_request_id uuid,
  p_status public.solana_payment_status,
  p_notes text DEFAULT NULL
) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public
AS $$
DECLARE
  v_admin uuid := auth.uid();
  v_request record;
BEGIN
  IF v_admin IS NULL OR NOT public.has_role(v_admin,'admin'::public.app_role) THEN
    RAISE EXCEPTION 'Forbidden';
  END IF;
  IF p_status IS NULL OR p_status NOT IN ('failed','expired') THEN
    RAISE EXCEPTION 'Only failure or expiry may be recorded manually';
  END IF;
  SELECT id, status INTO v_request
    FROM public.solana_payment_requests WHERE id=p_request_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Payment request not found'; END IF;
  IF v_request.status <> 'pending' THEN
    RAISE EXCEPTION 'Only pending Solana requests can be closed manually';
  END IF;
  UPDATE public.solana_payment_requests
     SET status=p_status WHERE id=p_request_id;
  INSERT INTO public.admin_audit_logs(
    admin_user_id,action,target_table,target_id,details
  ) VALUES (
    v_admin,'solana_pay_mark_'||p_status::text,
    'solana_payment_requests',p_request_id,
    jsonb_build_object('notes',p_notes,'prior_status',v_request.status)
  );
END;
$$;

REVOKE ALL ON FUNCTION public.admin_mark_solana_payment(
  uuid, public.solana_payment_status, text
) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_mark_solana_payment(
  uuid, public.solana_payment_status, text
) TO authenticated, service_role;
