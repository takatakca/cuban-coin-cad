-- FINANCIAL RELEASE GATE: an administrator clicking "Confirm" is not a
-- bank/PSP settlement proof. The legacy confirm_deposit(uuid) RPC instantly
-- credits the customer token wallet and writes purchase_credit without
-- authenticated bank evidence. Revoke ALL exposed API execution, including
-- service_role; retain original SQL/ledger history for independent audit.
--
-- A provider-native, verified signed event adapter plus double-entry
-- reconciliation must exist before any separate trusted confirmation
-- mechanism is released. This migration does not switch on PSP auto-credit.
REVOKE ALL ON FUNCTION public.confirm_deposit(uuid)
  FROM PUBLIC, anon, authenticated, service_role;

-- Older admin reconciliation procedures may still record notes, event
-- matching, or rejection/in-review states. They MUST NOT mint token
-- balances or claim confirmed payment without proven funds.
-- Acceptance: admin/client/service role direct confirm_deposit => permission
-- denied; verified deposits and customer balances unchanged.


-- Preserve the safe administrative parts of deposit reconciliation.
-- Old admin_set_deposit_recon emitted a NOT NULL notification title even
-- when p_status=NULL (the "Bank#" UI path), and allowed a manually supplied
-- "confirmed" reconciliation state without any bank/PSP proof.
-- The authenticated browser cannot directly UPDATE fiat_deposits following
-- our previous grants cleanup, so the reject status must change in this
-- explicitly admin-checked RPC, with an audit trail.
CREATE OR REPLACE FUNCTION public.admin_set_deposit_recon(
  p_deposit_id uuid, p_status public.deposit_recon_status,
  p_bank_confirmation text, p_notes text
) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public
AS $$
DECLARE
  v_admin uuid := auth.uid();
  v_dep record;
BEGIN
  IF v_admin IS NULL OR NOT public.has_role(v_admin, 'admin'::public.app_role) THEN
    RAISE EXCEPTION 'Forbidden' USING ERRCODE='42501';
  END IF;
  -- A manually entered bank reference NEVER means money was received.
  -- Marking "matched" requires a separately verified, signed bank event.
  IF p_status IS NOT NULL
     AND p_status NOT IN ('needs_review','rejected') THEN
    RAISE EXCEPTION 'Unverified deposit confirmation is disabled'
      USING ERRCODE='42501';
  END IF;
  IF p_bank_confirmation IS NOT NULL
     AND (length(btrim(p_bank_confirmation)) NOT BETWEEN 6 AND 128) THEN
    RAISE EXCEPTION 'Invalid bank reference' USING ERRCODE='22023';
  END IF;
  IF p_notes IS NOT NULL AND length(p_notes) > 2000 THEN
    RAISE EXCEPTION 'Invalid review notes' USING ERRCODE='22023';
  END IF;
  IF p_status IS NULL AND p_bank_confirmation IS NULL AND p_notes IS NULL THEN
    RAISE EXCEPTION 'No reconciliation change provided'
      USING ERRCODE='22023';
  END IF;

  SELECT id,user_id,status INTO v_dep
    FROM public.fiat_deposits WHERE id=p_deposit_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Deposit not found'; END IF;
  IF v_dep.status IN ('confirmed','rejected','cancelled') THEN
    RAISE EXCEPTION 'Terminal deposit cannot be changed';
  END IF;

  UPDATE public.fiat_deposits
     SET reconciliation_status = COALESCE(p_status,reconciliation_status),
         bank_confirmation_number = COALESCE(btrim(p_bank_confirmation),bank_confirmation_number),
         admin_notes = COALESCE(p_notes,admin_notes),
         status = CASE WHEN p_status='rejected'
             THEN 'rejected'::public.deposit_status ELSE status END
   WHERE id=p_deposit_id;

  -- Do not generate an empty title for a bank-reference-only update.
  IF p_status IS NOT NULL THEN
    INSERT INTO public.notifications(user_id,title,message,type)
    VALUES (v_dep.user_id,
      CASE WHEN p_status='rejected' THEN 'Deposit rejected'
           ELSE 'Deposit under review' END,
      CASE WHEN p_status='rejected' THEN 'Your deposit was rejected.'
           ELSE 'Your deposit requires additional review.' END,
      CASE WHEN p_status='rejected' THEN 'warning'::public.notification_type
           ELSE 'info'::public.notification_type END);
  END IF;

  INSERT INTO public.admin_audit_logs(admin_user_id,action,target_table,target_id,details)
  VALUES (v_admin,'set_deposit_recon','fiat_deposits',p_deposit_id,
    jsonb_build_object('status',p_status,
      'bank_reference_recorded',p_bank_confirmation IS NOT NULL,
      'notes_recorded',p_notes IS NOT NULL));
END;
$$;

REVOKE ALL ON FUNCTION public.admin_set_deposit_recon(
  uuid,public.deposit_recon_status,text,text
) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_set_deposit_recon(
  uuid,public.deposit_recon_status,text,text
) TO authenticated,service_role;


-- A manually selected webhook event/deposit pair is also not bank proof.
-- The legacy admin_match_webhook_event accepted arbitrary IDs and marked
-- both rows matched/processed without verifying amount, sender identity or
-- provider signature. Keep the historical events but disable browser and
-- backend exposed RPC execution until a provider-native event verifier
-- and immutable reconciliation contract is available.
REVOKE ALL ON FUNCTION public.admin_match_webhook_event(uuid,uuid)
  FROM PUBLIC, anon, authenticated, service_role;
