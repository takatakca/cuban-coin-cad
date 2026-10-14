-- CRITICAL: block direct Data API access to the privileged payment ingestion
-- function and hide payment-provider configuration from unauthenticated users.
--
-- The June 2026 migration created a SECURITY DEFINER ingest RPC without an
-- explicit EXECUTE revoke. Postgres defaults to EXECUTE for PUBLIC, which
-- makes an exposed public-schema RPC callable without going through the
-- HMAC-verified server route. Restrict it to the trusted service_role.
--
-- The same migration granted SELECT on payment_providers to anon and
-- authenticated with an RLS policy of USING (true), which unintentionally
-- permits reading config.webhook_secret when stored in the config JSON.
-- Keep the non-sensitive provider availability columns publicly queryable.

REVOKE ALL ON FUNCTION public.ingest_payment_webhook(
  text, text, text, text, jsonb, text, numeric, text
) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.ingest_payment_webhook(
  text, text, text, text, jsonb, text, numeric, text
) TO service_role;

-- Avoid leaking provider config to browser clients via SELECT *.
REVOKE SELECT ON TABLE public.payment_providers FROM PUBLIC, anon, authenticated;
GRANT SELECT (provider_name, status) ON public.payment_providers TO anon, authenticated;

-- Verify with a non-admin/anon JWT after applying:
--   GET /rest/v1/payment_providers?select=provider_name,status -> 200
--   GET /rest/v1/payment_providers?select=config -> 403
--   POST /rest/v1/rpc/ingest_payment_webhook -> permission denied
--   Service role may access the whole table and invoke the RPC.
-- RLS alone does not restrict which COLUMNS a publicly visible row exposes.
