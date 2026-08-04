CREATE TABLE IF NOT EXISTS public.pilot_message_templates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  template_type text NOT NULL UNIQUE CHECK (template_type IN ('customer_invite','merchant_invite','admin_tester')),
  subject text NOT NULL,
  body text NOT NULL,
  updated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

REVOKE ALL ON public.pilot_message_templates FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.pilot_message_templates TO authenticated;
GRANT ALL ON public.pilot_message_templates TO service_role;

ALTER TABLE public.pilot_message_templates ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "admins manage pilot message templates" ON public.pilot_message_templates;
CREATE POLICY "admins manage pilot message templates"
  ON public.pilot_message_templates FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

DROP TRIGGER IF EXISTS pilot_message_templates_touch ON public.pilot_message_templates;
CREATE TRIGGER pilot_message_templates_touch
  BEFORE UPDATE ON public.pilot_message_templates
  FOR EACH ROW EXECUTE FUNCTION public.pilot_touch_updated_at();

REVOKE EXECUTE ON FUNCTION public.pilot_touch_updated_at() FROM PUBLIC, anon, authenticated;

INSERT INTO public.pilot_message_templates (template_type, subject, body) VALUES
('customer_invite', 'Your Canada Coin Token pilot invitation',
'Hello,

You have been invited to join the Canada Coin Token private pilot as a customer tester.

Your invite code: {{invite_code}}

Get started here: {{signup_url}}

During the pilot you can fund your account, browse the marketplace, and place orders. Please share feedback from the Feedback page — it directly shapes the launch.

Thank you,
The Canada Coin Token Team'),
('merchant_invite', 'Merchant invitation — Canada Coin Token pilot',
'Hello,

Your business has been invited to join the Canada Coin Token private pilot as a merchant.

Your invite code: {{invite_code}}

Register here: {{signup_url}}

After signing up, complete your merchant application. Once approved you can list products, accept token payments, and request settlements.

Thank you,
The Canada Coin Token Team'),
('admin_tester', 'Admin tester access — Canada Coin Token pilot',
'Hello,

You have been granted admin tester access for the Canada Coin Token pilot.

Your invite code: {{invite_code}}

Sign up here: {{signup_url}}

Please review the admin console: pilot participants, deposits, settlements, compliance reports, and incident tracking. Log any defects in the Pilot Issues tracker.

Thank you,
The Canada Coin Token Team')
ON CONFLICT (template_type) DO NOTHING;