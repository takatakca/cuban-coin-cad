
CREATE TABLE IF NOT EXISTS public.pilot_issues (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reported_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  related_feedback_id uuid,
  related_user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  title text NOT NULL,
  description text,
  category text NOT NULL DEFAULT 'bug',
  severity text NOT NULL DEFAULT 'medium',
  status text NOT NULL DEFAULT 'open',
  admin_notes text,
  closed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS pilot_issues_status_idx ON public.pilot_issues(status);
CREATE INDEX IF NOT EXISTS pilot_issues_severity_idx ON public.pilot_issues(severity);
CREATE INDEX IF NOT EXISTS pilot_issues_created_at_idx ON public.pilot_issues(created_at DESC);
CREATE INDEX IF NOT EXISTS pilot_issues_reported_by_idx ON public.pilot_issues(reported_by);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.pilot_issues TO authenticated;
GRANT ALL ON public.pilot_issues TO service_role;

ALTER TABLE public.pilot_issues ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins manage all pilot issues"
  ON public.pilot_issues
  FOR ALL
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Users view own pilot issues"
  ON public.pilot_issues
  FOR SELECT
  TO authenticated
  USING (reported_by = auth.uid());

CREATE POLICY "Users create pilot issues"
  ON public.pilot_issues
  FOR INSERT
  TO authenticated
  WITH CHECK (reported_by = auth.uid());

CREATE TRIGGER pilot_issues_touch_updated_at
  BEFORE UPDATE ON public.pilot_issues
  FOR EACH ROW EXECUTE FUNCTION public.pilot_touch_updated_at();
