-- P0 Solana wallet ownership proof: bind signed nonce to an atomic DB
-- consume, require expiry, and disallow forged verified wallet link rows.
--
-- Legacy RLS policies allowed INSERT/UPDATE of the wallet-link row for its
-- owner without protecting "verified" or "nonce": browser callers could
-- simply set verified=true. RLS row ownership alone does not protect
-- trusted columns. Server SECURITY DEFINER link_solana_wallet continues
-- to issue random nonces; only the server verifies Ed25519 signatures.
REVOKE INSERT, UPDATE, DELETE ON TABLE public.solana_wallet_links
  FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.solana_wallet_links TO authenticated;

-- The old (uuid,text) overload ignores which signed nonce the server
-- validated and can be replayed/rotated during the signature check.
-- Explicitly close it (including for service_role); do not drop audit rows.
REVOKE ALL ON FUNCTION public.mark_solana_wallet_verified(uuid,text)
  FROM PUBLIC, anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.mark_solana_wallet_verified(
  p_user_id uuid, p_address text, p_nonce text
) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public
AS $$
DECLARE
  v_id uuid;
BEGIN
  IF p_user_id IS NULL OR p_address IS NULL OR p_nonce IS NULL
    OR p_nonce !~ '^[0-9a-f]{48}$' THEN
    RAISE EXCEPTION 'Invalid wallet challenge' USING ERRCODE='22023';
  END IF;

  -- This conditional UPDATE is the ownership proof's commit point:
  -- concurrent callers cannot consume the same nonce twice, and a
  -- challenge rotated after signature verification no longer matches.
  UPDATE public.solana_wallet_links
     SET verified = true, verified_at = now(),
         nonce = NULL, nonce_issued_at = NULL
   WHERE user_id = p_user_id
     AND wallet_address = p_address
     AND nonce = p_nonce
     AND nonce_issued_at >= now() - interval '10 minutes'
     AND nonce_issued_at <= now() + interval '1 minute'
  RETURNING id INTO v_id;

  IF v_id IS NULL THEN
    RAISE EXCEPTION 'Wallet challenge expired, replaced or already used'
      USING ERRCODE='42501';
  END IF;

  INSERT INTO public.notifications(user_id,title,message,type)
  VALUES (p_user_id,'Wallet verified',
    'Your Phantom wallet has been verified on devnet.','success');
END;
$$;

REVOKE ALL ON FUNCTION public.mark_solana_wallet_verified(uuid,text,text)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.mark_solana_wallet_verified(uuid,text,text)
  TO service_role;

-- Never re-enable browser INSERT/UPDATE for verified, nonce, wallet_address.
-- Real acceptance checks:
-- 1. signed-in user direct PATCH verified=true -> 42501
-- 2. signed-in user direct INSERT verified=true -> 42501
-- 3. correctly signed nonce, service-role RPC -> one success
-- 4. replay same nonce / rotated nonce / 11-minute-old nonce -> error
-- 5. old two-argument RPC, including service role -> permission denied
