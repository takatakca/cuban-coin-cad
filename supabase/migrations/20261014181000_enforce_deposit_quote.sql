-- Enforce credit-purchase quote integrity in PostgreSQL, not just in React.
-- A customer can bypass /buy and call the Supabase Data API directly.
-- Without this trigger, a malicious client could submit a small fiat_amount
-- and an arbitrarily large token_amount for manual admin confirmation.
--
-- This migration is additive. Review and apply through the authorized
-- Supabase migration process. Never overwrite existing finance/audit data.

CREATE OR REPLACE FUNCTION public.cct_enforce_deposit_quote()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
DECLARE
  v_rate numeric;
BEGIN
  -- The MVP funds only CCT, not CCPT directly.
  IF NEW.token <> 'CCT'
    OR NEW.fiat_amount IS NULL OR NEW.fiat_amount <= 0
    OR NEW.token_amount IS NULL OR NEW.token_amount <= 0 THEN
    RAISE EXCEPTION 'Invalid deposit amount or token' USING ERRCODE = '22023';
  END IF;

  -- The quote MUST match an active admin-maintained rate in the database.
  -- No client-provided exchange_rate or token_amount can define the rate.
  SELECT rate INTO v_rate
  FROM public.exchange_rates
  WHERE fiat_currency = NEW.fiat_currency
    AND token = NEW.token
    AND active = true
  LIMIT 1;

  IF v_rate IS NULL OR v_rate <= 0
    OR round(NEW.fiat_amount * v_rate, 4) <> NEW.token_amount THEN
    RAISE EXCEPTION 'Deposit quote does not match the active rate'
      USING ERRCODE = '22023';
  END IF;

  -- Authenticated customer-created requests must not self-declare payment.
  -- Admin and trusted service-role confirmations use separate RPCs.
  IF TG_OP = 'INSERT'
    AND auth.uid() IS NOT NULL
    AND NOT public.has_role(auth.uid(), 'admin')
    AND (NEW.status <> 'awaiting_payment' OR NEW.method <> 'interac') THEN
    RAISE EXCEPTION 'Customer deposits must await Interac confirmation'
      USING ERRCODE = '42501';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_cct_deposit_quote ON public.fiat_deposits;
CREATE TRIGGER trg_cct_deposit_quote
  BEFORE INSERT OR UPDATE OF fiat_currency, fiat_amount, token, token_amount
  ON public.fiat_deposits
  FOR EACH ROW EXECUTE FUNCTION public.cct_enforce_deposit_quote();

-- A quote change after payment is initiated should never happen casually.
-- Even privileged modifications to these four fields are verified against
-- the CURRENT published rate; perform legitimate corrections using audited
-- reversal/adjustment flows rather than mutating prior ledger history.
