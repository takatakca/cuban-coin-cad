-- P0: Restore the trust boundary between browser JWTs and financial RPCs.
--
-- An earlier guard_bypass() function used current_user inside SECURITY DEFINER.
-- This resolves to the function OWNER (e.g. postgres), not the caller, so
-- direct authenticated updates could silently bypass field guards.
-- Use the verified request JWT role + explicit admin grants instead.
--
-- Existing finance RPCs are SECURITY DEFINER and continue to write as their
-- trusted owner, while the browser only SELECTs receipts and balances.

CREATE OR REPLACE FUNCTION public.guard_bypass()
RETURNS boolean LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public
AS $$
BEGIN
  -- Read the verified JWT role, NOT current_user (the definer owner).
  IF auth.role() = 'service_role' THEN RETURN true; END IF;
  IF auth.uid() IS NOT NULL
     AND public.has_role(auth.uid(), 'admin'::public.app_role) THEN
    RETURN true;
  END IF;

  -- Authorized RPCs that reset verification within the same DB transaction
  -- use an existing transaction-local opt-in, for example
  -- merchant_set_solana_wallet. Never let the mere SECURITY DEFINER owner
  -- privilege bypass browser safeguards.
  IF auth.role() = 'authenticated'
     AND current_setting('app.guard_bypass', true) = 'on' THEN
    RETURN true;
  END IF;
  RETURN false;
END;
$$;

REVOKE ALL ON FUNCTION public.guard_bypass() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.guard_bypass() TO service_role;

-- A merchant owner cannot self-approve, switch legal jurisdictions to
-- receive an unauthorized currency, or change risk/payment approvals.
CREATE OR REPLACE FUNCTION public.guard_merchant_admin_fields()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public
AS $$
BEGIN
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
  NEW.solana_wallet_verified := OLD.solana_wallet_verified;
  NEW.solana_wallet_verified_at := OLD.solana_wallet_verified_at;
  NEW.created_at := OLD.created_at;
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.guard_merchant_admin_fields() FROM PUBLIC, anon, authenticated;

-- mark_phone_verified is invoked AFTER Twilio Verify acceptance exclusively
-- through the authenticated SERVER function using the service-role client.
-- Browser callers must not be able to call it with their own or another UID.
REVOKE ALL ON FUNCTION public.mark_phone_verified(uuid, text)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.mark_phone_verified(uuid, text)
  TO service_role;

-- Marketplace rows/amounts and financial balances are RPC-controlled.
-- Postgres grants and RLS are separate: old customer INSERT policies on
-- orders/order_items otherwise permit manufactured paid orders and receipts.
REVOKE INSERT, UPDATE, DELETE
  ON TABLE public.orders, public.order_items,
    public.wallets, public.wallet_balances, public.token_transactions
  FROM PUBLIC, anon, authenticated;

-- Customer deposit funding instructions remain creatable after the
-- server-validated quote trigger, but customers cannot change status,
-- payment reference, token/amount, or confirmation details after INSERT.
REVOKE UPDATE, DELETE ON TABLE public.fiat_deposits
  FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT ON TABLE public.fiat_deposits TO authenticated;

-- Read-only browser views continue to work. No service_role write grant is
-- removed, and existing SECURITY DEFINER finance RPCs remain authorized.
--
-- Mandatory rollout tests:
--   authenticated direct INSERT orders(status='paid') -> 42501
--   authenticated direct INSERT order_items -> 42501
--   authenticated UPDATE wallet_balances -> 42501
--   authenticated UPDATE fiat_deposits(status='confirmed') -> 42501
--   authenticated mark_phone_verified RPC -> 42501
--   authenticated own merchant UPDATE status/country/risk_level -> unchanged
--   approved service-role Twilio Verify -> profile verification succeeds
--   RPC purchase_product -> correct order/ledger/merchant balance credit
-- Do not enable finance operations before verifying against the actual CCT DB.
