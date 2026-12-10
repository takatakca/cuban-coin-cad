\set ON_ERROR_STOP on
BEGIN;

INSERT INTO auth.users (id,email,created_at) VALUES
 ('00000000-0000-4000-8000-0000000000d1','quote-buyer@test.invalid',now()-interval '30 days'),
 ('00000000-0000-4000-8000-0000000000d2','quote-merchant@test.invalid',now()-interval '30 days');

UPDATE public.profiles SET phone_verified=true, email_verified=true
 WHERE id IN ('00000000-0000-4000-8000-0000000000d1','00000000-0000-4000-8000-0000000000d2');

INSERT INTO public.kyc_cases(user_id,status,risk_level)
 VALUES ('00000000-0000-4000-8000-0000000000d1','approved','low');

INSERT INTO public.app_settings(key,value) VALUES
 ('transaction_quote_ttl_seconds',to_jsonb(120)),
 ('transaction_quote_conversion_fee',to_jsonb(0)),
 ('transaction_quote_marketplace_fee',to_jsonb(0))
ON CONFLICT (key) DO UPDATE SET value=excluded.value;

DO $$
BEGIN
 IF NOT EXISTS (SELECT 1 FROM public.app_settings WHERE key='cct_to_ccpt_rate' AND (value::text)::numeric > 0)
 THEN RAISE EXCEPTION 'QF setup: repository conversion rate missing'; END IF;
END $$;

INSERT INTO public.merchants
 (id,owner_user_id,business_name,country,status,risk_level,settlement_allowed,cuba_redemption_allowed)
VALUES
 ('00000000-0000-4000-8000-0000000000c1','00000000-0000-4000-8000-0000000000d2','CA quote merchant','CA','approved','low',false,false),
 ('00000000-0000-4000-8000-0000000000c2','00000000-0000-4000-8000-0000000000d2','CU quote merchant','CU','approved','low',false,true);

INSERT INTO public.products(id,merchant_id,title,price_cct,active) VALUES
 ('00000000-0000-4000-8000-0000000000a1','00000000-0000-4000-8000-0000000000c1','CA test product',5,true),
 ('00000000-0000-4000-8000-0000000000a2','00000000-0000-4000-8000-0000000000c2','CU test product',7,true);

INSERT INTO public.wallet_balances(wallet_id,token,balance)
 SELECT w.id,t.token,100
 FROM public.wallets w
 CROSS JOIN (VALUES ('CCT'::public.token_symbol),('CCPT'::public.token_symbol)) AS t(token)
 WHERE w.user_id='00000000-0000-4000-8000-0000000000d1'
ON CONFLICT (wallet_id,token) DO UPDATE SET balance=excluded.balance;

INSERT INTO public.wallet_balances(wallet_id,token,balance)
 SELECT w.id,t.token,0
 FROM public.wallets w
 CROSS JOIN (VALUES ('CCT'::public.token_symbol),('CCPT'::public.token_symbol)) AS t(token)
 WHERE w.user_id='00000000-0000-4000-8000-0000000000d2'
ON CONFLICT (wallet_id,token) DO UPDATE SET balance=excluded.balance;

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-0000000000d1","role":"authenticated"}',true);

SELECT (public.issue_transaction_quote('convert',10,NULL,1)->>'quote_id') AS q_convert \gset
SELECT public.execute_transaction_quote(:'q_convert'::uuid);

SELECT (public.issue_transaction_quote('pay',NULL,'00000000-0000-4000-8000-0000000000a1'::uuid,1)->>'quote_id') AS q_ca \gset
SELECT public.execute_transaction_quote(:'q_ca'::uuid);

SELECT (public.issue_transaction_quote('pay',NULL,'00000000-0000-4000-8000-0000000000a2'::uuid,1)->>'quote_id') AS q_cu \gset
SELECT public.execute_transaction_quote(:'q_cu'::uuid);

DO $$
BEGIN
 BEGIN
   PERFORM public.execute_transaction_quote((SELECT id FROM public.transaction_quotes WHERE user_id='00000000-0000-4000-8000-0000000000d1' AND intent='convert' AND consumed_at IS NOT NULL ORDER BY created_at LIMIT 1));
   RAISE EXCEPTION 'QF replay unexpectedly succeeded' USING ERRCODE='XX001';
 EXCEPTION WHEN raise_exception THEN
   IF SQLERRM <> 'Quote already consumed' THEN RAISE; END IF;
 END;
END $$;

RESET ROLE;

DO $$
DECLARE
 r numeric;
 cct numeric;
 ccpt numeric;
 ca_orders integer;
 cu_orders integer;
BEGIN
 SELECT (value::text)::numeric INTO r FROM public.app_settings WHERE key='cct_to_ccpt_rate';
 SELECT wb.balance INTO cct FROM public.wallet_balances wb JOIN public.wallets w ON w.id=wb.wallet_id
  WHERE w.user_id='00000000-0000-4000-8000-0000000000d1' AND wb.token='CCT';
 SELECT wb.balance INTO ccpt FROM public.wallet_balances wb JOIN public.wallets w ON w.id=wb.wallet_id
  WHERE w.user_id='00000000-0000-4000-8000-0000000000d1' AND wb.token='CCPT';
 SELECT count(*) INTO ca_orders FROM public.orders
  WHERE customer_user_id='00000000-0000-4000-8000-0000000000d1' AND merchant_id='00000000-0000-4000-8000-0000000000c1';
 SELECT count(*) INTO cu_orders FROM public.orders
  WHERE customer_user_id='00000000-0000-4000-8000-0000000000d1' AND merchant_id='00000000-0000-4000-8000-0000000000c2';

 IF cct IS DISTINCT FROM 85 THEN RAISE EXCEPTION 'QF CCT balance %, expected 85',cct; END IF;
 IF ccpt IS DISTINCT FROM round(100 + 10*r - 7,4) THEN
   RAISE EXCEPTION 'QF CCPT balance %, expected %',ccpt,round(100+10*r-7,4);
 END IF;
 IF ca_orders<>1 OR cu_orders<>1 THEN RAISE EXCEPTION 'QF order counts CA %, CU %',ca_orders,cu_orders; END IF;
 IF (SELECT count(*) FROM public.transaction_quotes
      WHERE user_id='00000000-0000-4000-8000-0000000000d1' AND consumed_at IS NOT NULL) <> 3 THEN
   RAISE EXCEPTION 'QF expected exactly 3 consumed quotes';
 END IF;
 IF has_function_privilege('authenticated','public.convert_cct_to_ccpt(numeric,text)'::regprocedure,'EXECUTE')
    OR has_function_privilege('authenticated','public.purchase_product(uuid,integer,public.token_symbol)'::regprocedure,'EXECUTE') THEN
   RAISE EXCEPTION 'QF legacy money RPC remains executable by authenticated';
 END IF;
 IF NOT has_function_privilege('authenticated','public.issue_transaction_quote(text,numeric,uuid,integer)'::regprocedure,'EXECUTE')
    OR NOT has_function_privilege('authenticated','public.execute_transaction_quote(uuid)'::regprocedure,'EXECUTE') THEN
   RAISE EXCEPTION 'QF quote RPC privileges missing';
 END IF;
 RAISE NOTICE 'QF OK: conversion + CA + CU via single-use server quotes; legacy RPCs closed';
END $$;

INSERT INTO public.transaction_quotes(
 id,user_id,intent,debit_token,credit_token,debit_amount,credit_amount,rate,fee,fee_token,created_at,expires_at
)
SELECT
 '00000000-0000-4000-8000-0000000000ee','00000000-0000-4000-8000-0000000000d1','convert',
 'CCT','CCPT',1,round((value::text)::numeric,4),(value::text)::numeric,0,'CCT',
 now()-interval '2 minutes',now()-interval '1 minute'
FROM public.app_settings WHERE key='cct_to_ccpt_rate';

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims','{"sub":"00000000-0000-4000-8000-0000000000d1","role":"authenticated"}',true);
DO $$
BEGIN
 BEGIN
   PERFORM public.execute_transaction_quote('00000000-0000-4000-8000-0000000000ee');
   RAISE EXCEPTION 'QF expired quote unexpectedly succeeded' USING ERRCODE='XX001';
 EXCEPTION WHEN raise_exception THEN
   IF SQLERRM <> 'Quote expired' THEN RAISE; END IF;
 END;
END $$;
RESET ROLE;

ROLLBACK;
