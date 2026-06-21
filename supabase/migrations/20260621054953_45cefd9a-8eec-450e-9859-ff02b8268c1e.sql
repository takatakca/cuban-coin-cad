
-- Seed pilot toggles (platform_settings already exists)
INSERT INTO public.platform_settings (key,value,description,is_dangerous) VALUES
  ('pilot_mode_enabled','true'::jsonb,'Master switch for pilot mode',false),
  ('public_signup_enabled','false'::jsonb,'Allow public sign ups (disables invite-only)',true),
  ('invite_only_registration','true'::jsonb,'Require valid invite code to register',false),
  ('max_pilot_users','25'::jsonb,'Maximum pilot customer participants',false),
  ('max_pilot_merchants','10'::jsonb,'Maximum pilot merchant participants',false),
  ('pilot_deposits_enabled','true'::jsonb,'Allow deposits during pilot',false),
  ('pilot_settlements_enabled','false'::jsonb,'Allow merchant settlements during pilot',false),
  ('pilot_solana_pay_enabled','true'::jsonb,'Allow Solana Pay during pilot',false)
ON CONFLICT (key) DO NOTHING;

-- Notifications: ensure link column exists
ALTER TABLE public.notifications ADD COLUMN IF NOT EXISTS link text;

CREATE TABLE public.pilot_invites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text, phone text,
  invite_type text NOT NULL CHECK (invite_type IN ('customer','merchant','admin_tester')),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','accepted','expired','revoked')),
  invite_code text NOT NULL UNIQUE DEFAULT encode(gen_random_bytes(8),'hex'),
  invited_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  accepted_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '30 days'),
  accepted_at timestamptz, notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT,INSERT,UPDATE,DELETE ON public.pilot_invites TO authenticated;
GRANT ALL ON public.pilot_invites TO service_role;
ALTER TABLE public.pilot_invites ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage invites" ON public.pilot_invites FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin'::public.app_role)) WITH CHECK (public.has_role(auth.uid(),'admin'::public.app_role));
CREATE POLICY "Users see own accepted invite" ON public.pilot_invites FOR SELECT TO authenticated
  USING (accepted_by = auth.uid());

CREATE TABLE public.pilot_participants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  merchant_id uuid REFERENCES public.merchants(id) ON DELETE SET NULL,
  participant_type text NOT NULL CHECK (participant_type IN ('customer','merchant','admin_tester')),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active','paused','completed','removed')),
  onboarding_status text NOT NULL DEFAULT 'invited' CHECK (onboarding_status IN ('invited','registered','verified','tested_deposit','tested_purchase','tested_dispute','completed')),
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT,INSERT,UPDATE,DELETE ON public.pilot_participants TO authenticated;
GRANT ALL ON public.pilot_participants TO service_role;
ALTER TABLE public.pilot_participants ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage participants" ON public.pilot_participants FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin'::public.app_role)) WITH CHECK (public.has_role(auth.uid(),'admin'::public.app_role));
CREATE POLICY "User sees own participant" ON public.pilot_participants FOR SELECT TO authenticated
  USING (user_id = auth.uid());

CREATE TABLE public.pilot_feedback (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  merchant_id uuid REFERENCES public.merchants(id) ON DELETE SET NULL,
  category text NOT NULL CHECK (category IN ('signup','kyc','deposit','marketplace','order','merchant_dashboard','settlement','solana_pay','general')),
  rating integer CHECK (rating BETWEEN 1 AND 5),
  title text, message text NOT NULL,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','reviewing','resolved','dismissed')),
  reviewed_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT,INSERT,UPDATE,DELETE ON public.pilot_feedback TO authenticated;
GRANT ALL ON public.pilot_feedback TO service_role;
ALTER TABLE public.pilot_feedback ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage feedback" ON public.pilot_feedback FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin'::public.app_role)) WITH CHECK (public.has_role(auth.uid(),'admin'::public.app_role));
CREATE POLICY "Users see own feedback" ON public.pilot_feedback FOR SELECT TO authenticated
  USING (user_id = auth.uid());
CREATE POLICY "Users create feedback" ON public.pilot_feedback FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE TABLE public.pilot_tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  participant_id uuid NOT NULL REFERENCES public.pilot_participants(id) ON DELETE CASCADE,
  task_key text NOT NULL, task_title text NOT NULL,
  sort_order integer NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'not_started' CHECK (status IN ('not_started','in_progress','completed','blocked')),
  notes text, completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (participant_id, task_key)
);
GRANT SELECT,INSERT,UPDATE,DELETE ON public.pilot_tasks TO authenticated;
GRANT ALL ON public.pilot_tasks TO service_role;
ALTER TABLE public.pilot_tasks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins manage tasks" ON public.pilot_tasks FOR ALL TO authenticated
  USING (public.has_role(auth.uid(),'admin'::public.app_role)) WITH CHECK (public.has_role(auth.uid(),'admin'::public.app_role));
CREATE POLICY "Participant sees own tasks" ON public.pilot_tasks FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.pilot_participants p WHERE p.id = participant_id AND p.user_id = auth.uid()));
CREATE POLICY "Participant updates own tasks" ON public.pilot_tasks FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.pilot_participants p WHERE p.id = participant_id AND p.user_id = auth.uid()));

CREATE OR REPLACE FUNCTION public.pilot_touch_updated_at() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END $$;
CREATE TRIGGER pilot_participants_touch BEFORE UPDATE ON public.pilot_participants
  FOR EACH ROW EXECUTE FUNCTION public.pilot_touch_updated_at();
CREATE TRIGGER pilot_tasks_touch BEFORE UPDATE ON public.pilot_tasks
  FOR EACH ROW EXECUTE FUNCTION public.pilot_touch_updated_at();

CREATE OR REPLACE FUNCTION public.validate_invite_code(p_code text)
RETURNS TABLE(valid boolean, invite_type text, email text, reason text)
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE inv public.pilot_invites%ROWTYPE;
BEGIN
  SELECT * INTO inv FROM public.pilot_invites WHERE invite_code = p_code;
  IF NOT FOUND THEN RETURN QUERY SELECT false, NULL::text, NULL::text, 'invalid'::text; RETURN; END IF;
  IF inv.status <> 'pending' THEN RETURN QUERY SELECT false, inv.invite_type, inv.email, inv.status; RETURN; END IF;
  IF inv.expires_at < now() THEN RETURN QUERY SELECT false, inv.invite_type, inv.email, 'expired'::text; RETURN; END IF;
  RETURN QUERY SELECT true, inv.invite_type, inv.email, NULL::text;
END $$;
GRANT EXECUTE ON FUNCTION public.validate_invite_code(text) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.accept_invite(p_code text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE inv public.pilot_invites%ROWTYPE; new_pid uuid; uid uuid := auth.uid();
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'auth required'; END IF;
  SELECT * INTO inv FROM public.pilot_invites WHERE invite_code = p_code FOR UPDATE;
  IF NOT FOUND OR inv.status <> 'pending' OR inv.expires_at < now() THEN
    RAISE EXCEPTION 'invite not valid';
  END IF;
  UPDATE public.pilot_invites SET status='accepted', accepted_by=uid, accepted_at=now() WHERE id = inv.id;
  INSERT INTO public.pilot_participants(user_id, participant_type, onboarding_status)
    VALUES (uid, inv.invite_type, 'registered') RETURNING id INTO new_pid;
  IF inv.invite_type = 'merchant' THEN
    INSERT INTO public.pilot_tasks(participant_id, task_key, task_title, sort_order) VALUES
      (new_pid,'merchant_apply','Submit merchant application',1),
      (new_pid,'merchant_docs','Add documents',2),
      (new_pid,'merchant_order','Receive a test order',3),
      (new_pid,'merchant_update','Update an order',4),
      (new_pid,'merchant_settlement','Request a settlement test',5),
      (new_pid,'merchant_feedback','Submit feedback',6);
  ELSE
    INSERT INTO public.pilot_tasks(participant_id, task_key, task_title, sort_order) VALUES
      (new_pid,'create_account','Create account',1),
      (new_pid,'verify_phone','Verify phone',2),
      (new_pid,'submit_kyc','Submit KYC',3),
      (new_pid,'request_deposit','Request a deposit',4),
      (new_pid,'complete_purchase','Complete a purchase',5),
      (new_pid,'submit_feedback','Open support / feedback',6),
      (new_pid,'solana_pay_test','Solana Pay test (optional)',7);
  END IF;
  RETURN new_pid;
END $$;
GRANT EXECUTE ON FUNCTION public.accept_invite(text) TO authenticated;
