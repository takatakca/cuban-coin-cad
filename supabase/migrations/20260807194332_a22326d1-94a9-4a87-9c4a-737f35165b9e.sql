
-- ============ KYC CASES ============
DROP POLICY IF EXISTS "update own kyc" ON public.kyc_cases;
CREATE POLICY "update own kyc"
ON public.kyc_cases
FOR UPDATE
TO authenticated
USING (user_id = auth.uid() AND status = ANY (ARRAY['not_started'::kyc_status, 'rejected'::kyc_status]))
WITH CHECK (user_id = auth.uid() AND status = ANY (ARRAY['not_started'::kyc_status, 'rejected'::kyc_status]));

CREATE OR REPLACE FUNCTION public.guard_kyc_admin_fields()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Only enforce for direct end-user sessions. SECURITY DEFINER admin RPCs run
  -- as the function owner and are unaffected.
  IF current_user IN ('authenticated', 'anon') AND NOT public.has_role(auth.uid(), 'admin') THEN
    NEW.status := OLD.status;
    NEW.reviewed_by := OLD.reviewed_by;
    NEW.reviewed_at := OLD.reviewed_at;
    NEW.rejection_reason := OLD.rejection_reason;
    NEW.risk_score := OLD.risk_score;
    NEW.risk_level := OLD.risk_level;
    NEW.user_id := OLD.user_id;
    NEW.created_at := OLD.created_at;
  END IF;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.guard_kyc_admin_fields() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS kyc_cases_guard_admin_fields ON public.kyc_cases;
CREATE TRIGGER kyc_cases_guard_admin_fields
BEFORE UPDATE ON public.kyc_cases
FOR EACH ROW EXECUTE FUNCTION public.guard_kyc_admin_fields();

-- ============ DISPUTES ============
DROP POLICY IF EXISTS "merchant respond dispute" ON public.disputes;
CREATE POLICY "merchant respond dispute"
ON public.disputes
FOR UPDATE
TO authenticated
USING (EXISTS (SELECT 1 FROM public.merchants m WHERE m.id = disputes.merchant_id AND m.owner_user_id = auth.uid()))
WITH CHECK (EXISTS (SELECT 1 FROM public.merchants m WHERE m.id = disputes.merchant_id AND m.owner_user_id = auth.uid()));

CREATE OR REPLACE FUNCTION public.guard_dispute_admin_fields()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF current_user IN ('authenticated', 'anon') AND NOT public.has_role(auth.uid(), 'admin') THEN
    NEW.admin_resolution := OLD.admin_resolution;
    NEW.resolved_at := OLD.resolved_at;
    NEW.order_id := OLD.order_id;
    NEW.user_id := OLD.user_id;
    NEW.merchant_id := OLD.merchant_id;
    NEW.created_at := OLD.created_at;
    -- customers/merchants may never move a dispute into an admin-only state
    IF NEW.status IS DISTINCT FROM OLD.status
       AND NEW.status NOT IN ('merchant_responded'::dispute_status, 'admin_review'::dispute_status) THEN
      NEW.status := OLD.status;
    END IF;
    -- customers cannot write the merchant response; merchants cannot rewrite the customer message
    IF EXISTS (SELECT 1 FROM public.merchants m WHERE m.id = OLD.merchant_id AND m.owner_user_id = auth.uid()) THEN
      NEW.customer_message := OLD.customer_message;
      NEW.reason := OLD.reason;
    ELSE
      NEW.merchant_response := OLD.merchant_response;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.guard_dispute_admin_fields() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS disputes_guard_admin_fields ON public.disputes;
CREATE TRIGGER disputes_guard_admin_fields
BEFORE UPDATE ON public.disputes
FOR EACH ROW EXECUTE FUNCTION public.guard_dispute_admin_fields();
