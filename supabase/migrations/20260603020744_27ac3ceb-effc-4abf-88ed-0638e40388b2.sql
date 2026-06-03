-- Enums
DO $$ BEGIN
  CREATE TYPE public.checklist_status AS ENUM ('pending','in_progress','completed','blocked');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.incident_severity AS ENUM ('low','medium','high','critical');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE public.incident_status AS ENUM ('open','investigating','resolved','closed');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- launch_checklist
CREATE TABLE IF NOT EXISTS public.launch_checklist (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  item_key text NOT NULL UNIQUE,
  label text NOT NULL,
  category text NOT NULL DEFAULT 'general',
  status public.checklist_status NOT NULL DEFAULT 'pending',
  notes text,
  sort_order integer NOT NULL DEFAULT 0,
  updated_by uuid,
  updated_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.launch_checklist TO authenticated;
GRANT ALL ON public.launch_checklist TO service_role;
ALTER TABLE public.launch_checklist ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admins manage launch checklist" ON public.launch_checklist
  FOR ALL USING (public.has_role(auth.uid(),'admin'))
  WITH CHECK (public.has_role(auth.uid(),'admin'));

-- platform_settings
CREATE TABLE IF NOT EXISTS public.platform_settings (
  key text PRIMARY KEY,
  value jsonb NOT NULL DEFAULT '{}'::jsonb,
  description text,
  is_dangerous boolean NOT NULL DEFAULT false,
  updated_by uuid,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.platform_settings TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.platform_settings TO authenticated;
GRANT ALL ON public.platform_settings TO service_role;
ALTER TABLE public.platform_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "anyone reads platform settings" ON public.platform_settings
  FOR SELECT USING (true);
CREATE POLICY "admins manage platform settings" ON public.platform_settings
  FOR ALL USING (public.has_role(auth.uid(),'admin'))
  WITH CHECK (public.has_role(auth.uid(),'admin'));

-- incident_reports
CREATE TABLE IF NOT EXISTS public.incident_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text,
  severity public.incident_severity NOT NULL DEFAULT 'low',
  status public.incident_status NOT NULL DEFAULT 'open',
  affected_users integer NOT NULL DEFAULT 0,
  affected_merchants integer NOT NULL DEFAULT 0,
  resolution_notes text,
  created_by uuid NOT NULL,
  resolved_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  resolved_at timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.incident_reports TO authenticated;
GRANT ALL ON public.incident_reports TO service_role;
ALTER TABLE public.incident_reports ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admins manage incidents" ON public.incident_reports
  FOR ALL USING (public.has_role(auth.uid(),'admin'))
  WITH CHECK (public.has_role(auth.uid(),'admin'));

-- Seed checklist
INSERT INTO public.launch_checklist (item_key,label,category,sort_order) VALUES
  ('legal_review','Legal review completed','legal',10),
  ('fintrac_msb','FINTRAC / MSB review completed','compliance',20),
  ('psp_review','PSP / payment provider review completed','compliance',30),
  ('sanctions_provider','Sanctions screening provider selected','compliance',40),
  ('cuba_pathway','Cuba merchant legal pathway confirmed','compliance',50),
  ('privacy_approved','Privacy policy approved','legal',60),
  ('terms_approved','Terms approved','legal',70),
  ('incident_response','Incident response process approved','ops',80),
  ('admin_2fa','Admin 2FA enabled','security',90),
  ('backup_tested','Backup / export process tested','ops',100),
  ('mainnet_disabled','Mainnet disabled','security',110),
  ('public_trading_disabled','Public trading disabled','security',120)
ON CONFLICT (item_key) DO NOTHING;

-- Seed platform settings
INSERT INTO public.platform_settings (key,value,description,is_dangerous) VALUES
  ('registration_enabled','true'::jsonb,'Allow new user signups',false),
  ('deposits_enabled','true'::jsonb,'Allow fiat deposits',false),
  ('marketplace_enabled','true'::jsonb,'Marketplace checkout enabled',false),
  ('solana_pay_enabled','true'::jsonb,'Solana Pay devnet checkout enabled',false),
  ('settlements_enabled','true'::jsonb,'Merchant settlement requests enabled',false),
  ('ccpt_conversion_enabled','true'::jsonb,'CCT to CCPT conversion enabled',false),
  ('maintenance_mode','false'::jsonb,'Show maintenance banner / block writes',false),
  ('mainnet_enabled','false'::jsonb,'DANGER: enable Solana mainnet (requires legal review)',true),
  ('public_trading_enabled','false'::jsonb,'DANGER: enable public token trading (NOT closed-loop)',true)
ON CONFLICT (key) DO NOTHING;