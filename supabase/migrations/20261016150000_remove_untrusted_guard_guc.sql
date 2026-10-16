-- P0: Reject client-controlled custom PostgreSQL settings as authority.
-- An earlier guard_bypass() treated current_setting('app.guard_bypass')
-- as proof that an authenticated request came from an approved RPC.
-- Any sufficiently privileged SQL entrypoint able to set that custom
-- setting could bypass merchant/admin and protected-profile field guards.
-- A per-transaction custom GUC is state, NOT caller authentication.
--
-- Fail closed: only the verified JWT service_role, or a signed-in DB admin
-- according to public.user_roles, may bypass protected-field guards.
CREATE OR REPLACE FUNCTION public.guard_bypass()
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.role() = 'service_role' THEN RETURN true; END IF;
  IF auth.uid() IS NOT NULL
     AND public.has_role(auth.uid(), 'admin'::public.app_role)
  THEN RETURN true; END IF;
  RETURN false;
END;
$$;

REVOKE ALL ON FUNCTION public.guard_bypass()
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.guard_bypass() TO service_role;

-- An owner must still be able to rotate a merchant's Solana destination
-- without administrative power. Never permit that rotation to preserve
-- an old wallet-verification approval for a different address.
-- All *other* merchant compliance, jurisdiction and approval columns are
-- preserved from OLD on untrusted authenticated writes.
CREATE OR REPLACE FUNCTION public.guard_merchant_admin_fields()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Regardless of caller privilege, an address rotation must NEVER carry
  -- a verification bit from the old Solana destination to the new address.
  IF NEW.solana_wallet_address IS DISTINCT FROM OLD.solana_wallet_address THEN
    NEW.solana_wallet_verified := false;
    NEW.solana_wallet_verified_at := NULL;
  END IF;
  IF public.guard_bypass() THEN RETURN NEW; END IF;

  NEW.id := OLD.id;
  NEW.owner_user_id := OLD.owner_user_id;
  NEW.country := OLD.country;
  NEW.status := OLD.status;
  NEW.approved_by := OLD.approved_by;
  NEW.approved_at := OLD.approved_at;
  NEW.rejected_reason := OLD.rejected_reason;
  NEW.settlement_allowed := OLD.settlement_allowed;
  NEW.cuba_redemption_allowed := OLD.cuba_redemption_allowed;
  NEW.risk_level := OLD.risk_level;
  NEW.due_diligence_notes := OLD.due_diligence_notes;

  IF NEW.solana_wallet_address IS NOT DISTINCT FROM OLD.solana_wallet_address THEN
    NEW.solana_wallet_verified := OLD.solana_wallet_verified;
    NEW.solana_wallet_verified_at := OLD.solana_wallet_verified_at;
  END IF;

  NEW.created_at := OLD.created_at;
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.guard_merchant_admin_fields()
  FROM PUBLIC, anon, authenticated;

-- Replace the previously authorized merchant wallet RPC that toggled
-- app.guard_bypass, so no application entrypoint requires the unsafe GUC.
CREATE OR REPLACE FUNCTION public.merchant_set_solana_wallet(
  p_merchant_id uuid,
  p_address text
) RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user uuid := auth.uid();
BEGIN
  IF v_user IS NULL
     OR NOT EXISTS (
       SELECT 1 FROM public.merchants
       WHERE id=p_merchant_id AND owner_user_id=v_user
     )
  THEN
    RAISE EXCEPTION 'Forbidden' USING ERRCODE='42501';
  END IF;

  -- Allow removing an existing destination; any new destination must
  -- at least have the length/base58 shape of a Solana public address.
  -- Real cryptographic wallet ownership requires the separate signed
  -- nonce verifier; changing this field never marks it verified.
  IF p_address IS NOT NULL
     AND (length(p_address) NOT BETWEEN 32 AND 44
          OR p_address !~ '^[1-9A-HJ-NP-Za-km-z]+$')
  THEN
    RAISE EXCEPTION 'Invalid Solana wallet address' USING ERRCODE='22023';
  END IF;

  UPDATE public.merchants
     SET solana_wallet_address=p_address,
         updated_at=now()
   WHERE id=p_merchant_id;
  -- The guard automatically clears wallet verified/verified_at only when
  -- the address changes, leaving all other protected fields untouched.
END;
$$;

REVOKE ALL ON FUNCTION public.merchant_set_solana_wallet(uuid,text)
  FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.merchant_set_solana_wallet(uuid,text)
  TO authenticated, service_role;

-- Required DB/JWT negative checks:
-- authenticated SET LOCAL app.guard_bypass='on' then UPDATE merchants
--   country/status/risk_level/verified => remains OLD value.
-- authenticated UPDATE profiles(phone_verified=true) even with the custom
--   GUC => phone_verified remains OLD value.
-- authenticated merchant_set_solana_wallet new valid address => succeeds,
--   sets verified=false; unrelated country/status/risk remain immutable.
-- authenticated self-verify same address without genuine signed nonce =>
--   verified remains false (unless a trusted verifier already set true).
-- actual service_role / real DB admin authorized operations remain valid.
