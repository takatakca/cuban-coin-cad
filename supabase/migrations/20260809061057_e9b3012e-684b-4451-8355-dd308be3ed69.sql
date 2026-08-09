-- ============ ENUMS ============
DO $$ BEGIN
  CREATE TYPE public.risk_decision AS ENUM ('allow','step_up','manual_review','block');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- ============ transaction_risk_assessments ============
CREATE TABLE IF NOT EXISTS public.transaction_risk_assessments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  transaction_type text NOT NULL,
  related_id uuid,
  amount numeric NOT NULL DEFAULT 0,
  token_symbol public.token_symbol,
  risk_score integer NOT NULL DEFAULT 0,
  risk_level public.risk_level NOT NULL DEFAULT 'low',
  decision public.risk_decision NOT NULL DEFAULT 'allow',
  rules_triggered jsonb NOT NULL DEFAULT '[]'::jsonb,
  device_context jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  reviewed_by uuid REFERENCES auth.users(id),
  reviewed_at timestamptz
);

GRANT SELECT ON public.transaction_risk_assessments TO authenticated;
GRANT ALL ON public.transaction_risk_assessments TO service_role;
ALTER TABLE public.transaction_risk_assessments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "risk_self_select" ON public.transaction_risk_assessments
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "risk_admin_select" ON public.transaction_risk_assessments
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'admin'));
CREATE POLICY "risk_admin_update" ON public.transaction_risk_assessments
  FOR UPDATE TO authenticated USING (public.has_role(auth.uid(),'admin'))
  WITH CHECK (public.has_role(auth.uid(),'admin'));

CREATE INDEX IF NOT EXISTS idx_tra_user ON public.transaction_risk_assessments(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_tra_decision ON public.transaction_risk_assessments(decision, created_at DESC);

-- ============ user_sessions ============
CREATE TABLE IF NOT EXISTS public.user_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  session_key text NOT NULL,
  device_name text,
  browser text,
  os text,
  trusted boolean NOT NULL DEFAULT false,
  first_seen timestamptz NOT NULL DEFAULT now(),
  last_seen timestamptz NOT NULL DEFAULT now(),
  revoked_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, session_key)
);

GRANT SELECT, UPDATE ON public.user_sessions TO authenticated;
GRANT ALL ON public.user_sessions TO service_role;
ALTER TABLE public.user_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "sessions_self_select" ON public.user_sessions
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "sessions_admin_select" ON public.user_sessions
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'admin'));
CREATE POLICY "sessions_self_revoke" ON public.user_sessions
  FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS idx_sessions_user ON public.user_sessions(user_id, last_seen DESC);

-- ============ rate_limit_events ============
CREATE TABLE IF NOT EXISTS public.rate_limit_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  action text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.rate_limit_events TO authenticated;
GRANT ALL ON public.rate_limit_events TO service_role;
ALTER TABLE public.rate_limit_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY "rl_self_select" ON public.rate_limit_events
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "rl_admin_select" ON public.rate_limit_events
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'admin'));

CREATE INDEX IF NOT EXISTS idx_rl_lookup ON public.rate_limit_events(user_id, action, created_at DESC);

-- ============ rate limiter ============
CREATE OR REPLACE FUNCTION public.consume_rate_limit(
  p_action text,
  p_max integer,
  p_window_seconds integer
) RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user uuid := auth.uid();
  v_count integer;
BEGIN
  IF v_user IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  DELETE FROM public.rate_limit_events
   WHERE created_at < now() - interval '1 day';

  SELECT count(*) INTO v_count
    FROM public.rate_limit_events
   WHERE user_id = v_user
     AND action = p_action
     AND created_at > now() - make_interval(secs => p_window_seconds);

  IF v_count >= p_max THEN
    RETURN false;
  END IF;

  INSERT INTO public.rate_limit_events(user_id, action) VALUES (v_user, p_action);
  RETURN true;
END;
$$;

REVOKE ALL ON FUNCTION public.consume_rate_limit(text,integer,integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.consume_rate_limit(text,integer,integer) TO authenticated, service_role;

-- ============ session touch / revoke ============
CREATE OR REPLACE FUNCTION public.touch_session(
  p_session_key text,
  p_device_name text DEFAULT NULL,
  p_browser text DEFAULT NULL,
  p_os text DEFAULT NULL
) RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user uuid := auth.uid();
  v_id uuid;
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;

  INSERT INTO public.user_sessions(user_id, session_key, device_name, browser, os)
  VALUES (v_user, p_session_key, p_device_name, p_browser, p_os)
  ON CONFLICT (user_id, session_key) DO UPDATE
    SET last_seen = now(),
        device_name = COALESCE(EXCLUDED.device_name, public.user_sessions.device_name),
        browser = COALESCE(EXCLUDED.browser, public.user_sessions.browser),
        os = COALESCE(EXCLUDED.os, public.user_sessions.os)
  RETURNING id INTO v_id;

  RETURN v_id;
END;
$$;

REVOKE ALL ON FUNCTION public.touch_session(text,text,text,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.touch_session(text,text,text,text) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.revoke_session(p_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE v_user uuid := auth.uid();
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;
  UPDATE public.user_sessions
     SET revoked_at = now(), trusted = false
   WHERE id = p_id AND user_id = v_user;
END;
$$;

REVOKE ALL ON FUNCTION public.revoke_session(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.revoke_session(uuid) TO authenticated, service_role;

-- ============ risk engine ============
CREATE OR REPLACE FUNCTION public.assess_transaction_risk(
  p_transaction_type text,
  p_amount numeric,
  p_token public.token_symbol DEFAULT NULL,
  p_related_id uuid DEFAULT NULL,
  p_device jsonb DEFAULT '{}'::jsonb
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user uuid := auth.uid();
  v_score integer := 0;
  v_rules jsonb := '[]'::jsonb;
  v_level public.risk_level;
  v_decision public.risk_decision;
  v_profile record;
  v_kyc record;
  v_created timestamptz;
  v_n integer;
  v_id uuid;
BEGIN
  IF v_user IS NULL THEN RAISE EXCEPTION 'Not authenticated'; END IF;

  SELECT created_at INTO v_created FROM auth.users WHERE id = v_user;
  IF v_created > now() - interval '24 hours' THEN
    v_score := v_score + 15;
    v_rules := v_rules || jsonb_build_array(jsonb_build_object('rule','new_account','detail','Account created in the last 24 hours','weight',15));
  END IF;

  SELECT phone_verified, email_verified INTO v_profile FROM public.profiles WHERE id = v_user;
  IF v_profile IS NOT NULL AND NOT COALESCE(v_profile.phone_verified,false) THEN
    v_score := v_score + 20;
    v_rules := v_rules || jsonb_build_array(jsonb_build_object('rule','phone_unverified','detail','Phone number is not verified','weight',20));
  END IF;

  SELECT status, risk_level INTO v_kyc FROM public.kyc_cases WHERE user_id = v_user ORDER BY created_at DESC LIMIT 1;
  IF v_kyc IS NULL OR v_kyc.status <> 'approved' THEN
    v_score := v_score + 20;
    v_rules := v_rules || jsonb_build_array(jsonb_build_object('rule','kyc_incomplete','detail','Identity verification is not approved','weight',20));
  END IF;
  IF v_kyc IS NOT NULL AND v_kyc.risk_level = 'blocked' THEN
    v_score := v_score + 100;
    v_rules := v_rules || jsonb_build_array(jsonb_build_object('rule','account_blocked','detail','Compliance has restricted this account','weight',100));
  END IF;

  SELECT count(*) INTO v_n FROM public.fiat_deposits
   WHERE user_id = v_user AND created_at > now() - interval '1 hour';
  IF v_n >= 3 THEN
    v_score := v_score + 20;
    v_rules := v_rules || jsonb_build_array(jsonb_build_object('rule','deposit_velocity','detail','3 or more deposits created in the last hour','weight',20));
  END IF;

  SELECT count(*) INTO v_n FROM public.fiat_deposits
   WHERE user_id = v_user AND status NOT IN ('confirmed','rejected');
  IF v_n >= 3 THEN
    v_score := v_score + 10;
    v_rules := v_rules || jsonb_build_array(jsonb_build_object('rule','pending_deposits','detail','Several deposits are still awaiting confirmation','weight',10));
  END IF;

  SELECT count(*) INTO v_n FROM public.refunds
   WHERE user_id = v_user AND created_at > now() - interval '30 days';
  IF v_n >= 3 THEN
    v_score := v_score + 15;
    v_rules := v_rules || jsonb_build_array(jsonb_build_object('rule','refund_frequency','detail','High number of refunds in the last 30 days','weight',15));
  END IF;

  SELECT count(*) INTO v_n FROM public.disputes
   WHERE user_id = v_user AND created_at > now() - interval '30 days';
  IF v_n >= 2 THEN
    v_score := v_score + 10;
    v_rules := v_rules || jsonb_build_array(jsonb_build_object('rule','dispute_frequency','detail','Multiple disputes opened in the last 30 days','weight',10));
  END IF;

  SELECT count(*) INTO v_n FROM public.fraud_events
   WHERE user_id = v_user AND status = 'open' AND severity IN ('high','critical');
  IF v_n > 0 THEN
    v_score := v_score + 30;
    v_rules := v_rules || jsonb_build_array(jsonb_build_object('rule','open_fraud_events','detail','Open high-severity fraud events on this account','weight',30));
  END IF;

  IF COALESCE(p_amount,0) >= 5000 THEN
    v_score := v_score + 20;
    v_rules := v_rules || jsonb_build_array(jsonb_build_object('rule','large_amount','detail','Amount is unusually large for the pilot','weight',20));
  ELSIF COALESCE(p_amount,0) >= 2000 THEN
    v_score := v_score + 10;
    v_rules := v_rules || jsonb_build_array(jsonb_build_object('rule','elevated_amount','detail','Amount is above the typical pilot transaction','weight',10));
  END IF;

  IF COALESCE(p_device->>'new_device','false') = 'true' THEN
    v_score := v_score + 10;
    v_rules := v_rules || jsonb_build_array(jsonb_build_object('rule','new_device','detail','First time this device has been seen','weight',10));
  END IF;

  v_level := CASE
    WHEN v_score >= 80 THEN 'blocked'::public.risk_level
    WHEN v_score >= 50 THEN 'high'::public.risk_level
    WHEN v_score >= 25 THEN 'medium'::public.risk_level
    ELSE 'low'::public.risk_level END;

  v_decision := CASE
    WHEN v_score >= 100 THEN 'block'::public.risk_decision
    WHEN v_score >= 80 THEN 'manual_review'::public.risk_decision
    WHEN v_score >= 35 THEN 'step_up'::public.risk_decision
    ELSE 'allow'::public.risk_decision END;

  INSERT INTO public.transaction_risk_assessments(
    user_id, transaction_type, related_id, amount, token_symbol,
    risk_score, risk_level, decision, rules_triggered, device_context)
  VALUES (v_user, p_transaction_type, p_related_id, COALESCE(p_amount,0), p_token,
    v_score, v_level, v_decision, v_rules,
    jsonb_strip_nulls(jsonb_build_object(
      'browser', p_device->>'browser',
      'os', p_device->>'os',
      'new_device', p_device->>'new_device')))
  RETURNING id INTO v_id;

  RETURN jsonb_build_object(
    'assessment_id', v_id,
    'risk_score', v_score,
    'risk_level', v_level,
    'decision', v_decision,
    'rules', v_rules);
END;
$$;

REVOKE ALL ON FUNCTION public.assess_transaction_risk(text,numeric,public.token_symbol,uuid,jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.assess_transaction_risk(text,numeric,public.token_symbol,uuid,jsonb) TO authenticated, service_role;