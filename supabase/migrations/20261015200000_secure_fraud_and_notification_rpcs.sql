-- P0: Never allow a browser client to forge a security incident, attach
-- a high-severity compliance flag to arbitrary accounts or impersonate
-- system notifications via the public PostgREST RPC surface.
--
-- The original May 2026 RPCs used SECURITY DEFINER with default PUBLIC
-- EXECUTE. record_fraud_event trusts an arbitrary p_user_id and writes
-- compliance_flags. Only trusted server/backend routines may call it.
-- Existing trusted SECURITY DEFINER finance routines still run as the
-- function owner and continue to record risk events.
REVOKE ALL ON FUNCTION public.record_fraud_event(
  uuid, text, public.fraud_severity, text, text, jsonb
) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_fraud_event(
  uuid, text, public.fraud_severity, text, text, jsonb
) TO service_role;

-- The /buy page still sends a "Transfer instructions" notification to
-- the current signed-in customer. Preserve that user-facing behavior
-- without allowing an authenticated client to notify OTHER users.
-- Privileged service_role and authorized admin flows may notify others.
CREATE OR REPLACE FUNCTION public.create_notification(
  p_user_id uuid,
  p_title text,
  p_message text,
  p_type public.notification_type
) RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_caller uuid := auth.uid();
  v_id uuid;
BEGIN
  IF p_user_id IS NULL
     OR p_title IS NULL OR length(btrim(p_title)) NOT BETWEEN 1 AND 150
     OR p_message IS NOT NULL AND length(p_message) > 2000 THEN
    RAISE EXCEPTION 'Invalid notification payload' USING ERRCODE = '22023';
  END IF;

  IF auth.role() IS DISTINCT FROM 'service_role'
     AND NOT (
       v_caller IS NOT NULL
       AND (
         v_caller = p_user_id
         OR public.has_role(v_caller, 'admin'::public.app_role)
       )
     ) THEN
    RAISE EXCEPTION 'Cannot notify another user' USING ERRCODE = '42501';
  END IF;

  -- Browser-generated notices are never authoritative status messages.
  -- /buy only needs the non-financial "instructions ready" self-notice.
  -- Success, danger and payout/credit confirmation notices must originate
  -- from trusted server/finance routines rather than arbitrary browser RPCs.
  IF auth.role() IS DISTINCT FROM 'service_role'
     AND NOT COALESCE(public.has_role(v_caller, 'admin'::public.app_role), false)
     AND (
       p_type IS DISTINCT FROM 'info'::public.notification_type
       OR btrim(p_title) <> 'Transfer instructions ready'
     ) THEN
    RAISE EXCEPTION 'Client cannot create authoritative notifications'
      USING ERRCODE = '42501';
  END IF;

  INSERT INTO public.notifications(user_id, title, message, type)
    VALUES (p_user_id, btrim(p_title), p_message,
            COALESCE(p_type, 'info'::public.notification_type))
    RETURNING id INTO v_id;
  RETURN v_id;
END;
$$;

REVOKE ALL ON FUNCTION public.create_notification(
  uuid, text, text, public.notification_type
) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_notification(
  uuid, text, text, public.notification_type
) TO authenticated, service_role;

-- Real role/JWT negative tests needed before rollout:
-- authenticated record_fraud_event(user_id=victim) -> permission denied
-- anon record_fraud_event(...) -> permission denied
-- authenticated create_notification(other user's ID) -> 42501
-- authenticated create_notification(self) -> success
-- service_role record_fraud_event -> success, audit shows actual server call
