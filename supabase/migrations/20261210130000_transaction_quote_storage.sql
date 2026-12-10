-- Foundation only: no issuance or money-moving execution exposed yet.
CREATE TABLE public.transaction_quotes (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 user_id uuid NOT NULL REFERENCES auth.users(id),
 intent text NOT NULL CHECK (intent IN ('convert','pay')),
 product_id uuid REFERENCES public.products(id),
 merchant_id uuid REFERENCES public.merchants(id),
 debit_token public.token_symbol NOT NULL,
 credit_token public.token_symbol NOT NULL,
 debit_amount numeric NOT NULL CHECK (debit_amount > 0 AND debit_amount < 'Infinity'::numeric),
 credit_amount numeric NOT NULL CHECK (credit_amount > 0 AND credit_amount < 'Infinity'::numeric),
 rate numeric NOT NULL CHECK (rate > 0 AND rate < 'Infinity'::numeric),
 fee numeric NOT NULL CHECK (fee >= 0 AND fee < 'Infinity'::numeric),
 fee_token public.token_symbol NOT NULL,
 created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 expires_at timestamptz NOT NULL,
 consumed_at timestamptz,
 CHECK (expires_at > created_at),
 CHECK (consumed_at IS NULL OR (consumed_at >= created_at AND consumed_at < expires_at)),
 CHECK ((intent = 'convert' AND product_id IS NULL AND merchant_id IS NULL AND debit_token = 'CCT' AND credit_token = 'CCPT') OR
 (intent = 'pay' AND product_id IS NOT NULL AND merchant_id IS NOT NULL AND debit_token = credit_token))
);
ALTER TABLE public.transaction_quotes ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.transaction_quotes FROM PUBLIC, anon, authenticated, service_role;
-- No browser policy and no public issuance/consumption function.
-- A later trusted RPC must lock the quote, validate current terms, and
-- consume it in the same transaction as ledger execution.
