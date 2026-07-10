
DROP POLICY IF EXISTS "anyone reads settings" ON public.app_settings;
CREATE POLICY "authenticated reads settings" ON public.app_settings
  FOR SELECT TO authenticated USING (true);
REVOKE SELECT ON public.app_settings FROM anon;

DROP POLICY IF EXISTS "anyone reads platform settings" ON public.platform_settings;
CREATE POLICY "authenticated reads platform settings" ON public.platform_settings
  FOR SELECT TO authenticated USING (true);
REVOKE SELECT ON public.platform_settings FROM anon;

DROP POLICY IF EXISTS "anyone reads providers" ON public.payment_providers;
CREATE POLICY "authenticated reads providers" ON public.payment_providers
  FOR SELECT TO authenticated USING (true);
REVOKE SELECT ON public.payment_providers FROM anon, authenticated;
GRANT SELECT (id, provider_name, status, created_at, updated_at) ON public.payment_providers TO authenticated;

REVOKE SELECT ON public.merchants FROM anon;
GRANT SELECT (id, owner_user_id, business_name, description, country, status, city, business_type, cuba_redemption_allowed, created_at) ON public.merchants TO anon;

DROP POLICY IF EXISTS "only admins insert roles" ON public.user_roles;
CREATE POLICY "only admins insert roles" ON public.user_roles
  AS RESTRICTIVE FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));
DROP POLICY IF EXISTS "only admins update roles" ON public.user_roles;
CREATE POLICY "only admins update roles" ON public.user_roles
  AS RESTRICTIVE FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

DO $$
DECLARE
  fn record;
  keep_anon text[] := ARRAY['has_role', 'validate_invite_code'];
BEGIN
  FOR fn IN
    SELECT p.oid, p.proname,
           'public.' || quote_ident(p.proname) || '(' || pg_get_function_identity_arguments(p.oid) || ')' AS sig
    FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public' AND p.prosecdef
  LOOP
    EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC', fn.sig);
    IF NOT (fn.proname = ANY(keep_anon)) THEN
      EXECUTE format('REVOKE EXECUTE ON FUNCTION %s FROM anon', fn.sig);
    ELSE
      EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO anon', fn.sig);
    END IF;
    IF fn.proname IN ('handle_new_user', 'sync_email_verified', '_ensure_merchant_balance') THEN
      EXECUTE format('REVOKE EXECUTE ON FUNCTION %s FROM authenticated', fn.sig);
    ELSE
      EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO authenticated', fn.sig);
    END IF;
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO service_role', fn.sig);
  END LOOP;
END $$;
