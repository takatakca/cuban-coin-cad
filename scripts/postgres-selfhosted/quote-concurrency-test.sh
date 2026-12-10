#!/usr/bin/env bash
set -euo pipefail
: "${PGURL:?PGURL required}"
PSQL=(psql "$PGURL" -X -q -v ON_ERROR_STOP=1 --no-psqlrc)
BUYER=00000000-0000-4000-8000-0000000000f1

cleanup() {
  "${PSQL[@]}" >/dev/null 2>&1 <<SQL || true
DELETE FROM public.token_conversions WHERE user_id='$BUYER';
DELETE FROM public.transaction_risk_assessments WHERE user_id='$BUYER';
DELETE FROM public.notifications WHERE user_id='$BUYER';
DELETE FROM public.transaction_quotes WHERE user_id='$BUYER';
DELETE FROM public.kyc_cases WHERE user_id='$BUYER';
DELETE FROM auth.users WHERE id='$BUYER';
DELETE FROM public.app_settings WHERE key IN ('transaction_quote_ttl_seconds','transaction_quote_conversion_fee','transaction_quote_marketplace_fee');
SQL
}
trap cleanup EXIT

"${PSQL[@]}" <<SQL
INSERT INTO auth.users(id,email,created_at)
VALUES ('$BUYER','quote-race@test.invalid',now()-interval '30 days');
UPDATE public.profiles SET phone_verified=true,email_verified=true WHERE id='$BUYER';
INSERT INTO public.kyc_cases(user_id,status,risk_level) VALUES ('$BUYER','approved','low');
INSERT INTO public.app_settings(key,value) VALUES
 ('transaction_quote_ttl_seconds',to_jsonb(120)),
 ('transaction_quote_conversion_fee',to_jsonb(0)),
 ('transaction_quote_marketplace_fee',to_jsonb(0))
ON CONFLICT(key) DO UPDATE SET value=excluded.value;
INSERT INTO public.wallet_balances(wallet_id,token,balance)
SELECT w.id,t.token,100
FROM public.wallets w
CROSS JOIN (VALUES ('CCT'::public.token_symbol),('CCPT'::public.token_symbol)) t(token)
WHERE w.user_id='$BUYER'
ON CONFLICT(wallet_id,token) DO UPDATE SET balance=excluded.balance;
SQL

QUOTE=$("${PSQL[@]}" -At <<SQL | tail -n 1
BEGIN;
SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claims='{"sub":"$BUYER","role":"authenticated"}';
SELECT public.issue_transaction_quote('convert',10,NULL,1)->>'quote_id';
COMMIT;
SQL
)
if [[ -z "$QUOTE" ]]; then echo "quote concurrency: no quote id" >&2; exit 1; fi

run_exec() {
  local out=$1
  "${PSQL[@]}" >"$out" 2>&1 <<SQL
BEGIN;
SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claims='{"sub":"$BUYER","role":"authenticated"}';
SELECT public.execute_transaction_quote('$QUOTE'::uuid);
COMMIT;
SQL
}

o1=$(mktemp); o2=$(mktemp)
set +e
run_exec "$o1" & p1=$!
run_exec "$o2" & p2=$!
wait "$p1"; r1=$?
wait "$p2"; r2=$?
set -e

if [[ $r1 -eq 0 && $r2 -eq 0 ]]; then
  cat "$o1" "$o2" >&2
  echo "quote concurrency: both executions succeeded" >&2
  exit 1
fi
if [[ $r1 -ne 0 && $r2 -ne 0 ]]; then
  cat "$o1" "$o2" >&2
  echo "quote concurrency: both executions failed" >&2
  exit 1
fi
if ! cat "$o1" "$o2" | grep -q "Quote already consumed"; then
  cat "$o1" "$o2" >&2
  echo "quote concurrency: loser did not fail as already consumed" >&2
  exit 1
fi
rm -f "$o1" "$o2"

"${PSQL[@]}" <<SQL
DO $$
DECLARE n integer; consumed timestamptz; cct numeric;
BEGIN
 SELECT count(*) INTO n FROM public.token_conversions
  WHERE user_id='$BUYER' AND idempotency_key='quote:$QUOTE';
 IF n<>1 THEN RAISE EXCEPTION 'QC expected one conversion, got %',n; END IF;
 SELECT consumed_at INTO consumed FROM public.transaction_quotes WHERE id='$QUOTE';
 IF consumed IS NULL THEN RAISE EXCEPTION 'QC quote was not consumed'; END IF;
 SELECT wb.balance INTO cct FROM public.wallet_balances wb JOIN public.wallets w ON w.id=wb.wallet_id
  WHERE w.user_id='$BUYER' AND wb.token='CCT';
 IF cct IS DISTINCT FROM 90 THEN RAISE EXCEPTION 'QC CCT balance %, expected 90',cct; END IF;
 RAISE NOTICE 'QC OK: concurrent double execution serialized to exactly one conversion';
END $$;
SQL
