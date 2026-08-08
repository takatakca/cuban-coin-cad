drop policy if exists "authenticated reads providers" on public.payment_providers;
revoke select on public.payment_providers from anon;