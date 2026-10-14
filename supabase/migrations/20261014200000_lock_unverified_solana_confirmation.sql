-- Closed-loop devnet: wallet signatures and on-chain payments are NOT the
-- same thing. Protect privileged verification and prohibit manual fake-paid
-- order confirmation until a real Solana RPC transaction verifier exists.
--
-- Browser clients must never self-assert wallet ownership by calling
-- mark_solana_wallet_verified directly; the server verifies the Ed25519
-- challenge before invoking that RPC using service_role.

REVOKE ALL ON FUNCTION public.mark_solana_wallet_verified(uuid,text)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.mark_solana_wallet_verified(uuid,text)
  TO service_role;

-- Browser users cannot submit arbitrary confirmed Solana transaction records.
REVOKE ALL ON FUNCTION public.record_solana_transaction(
  uuid, public.token_symbol, text, public.solana_tx_type,
  numeric, text, text, public.solana_tx_status, text, jsonb
) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_solana_transaction(
  uuid, public.token_symbol, text, public.solana_tx_type,
  numeric, text, text, public.solana_tx_status, text, jsonb
) TO service_role;

-- Historic admin_confirm_solana_payment trusts a supplied signature but
-- does not query/verify Solana devnet program ID, transfer, mint, amount,
-- recipient, reference or confirmation depth. Never allow it to mark paid.
-- Exclude both authenticated and service-role API clients for now.
REVOKE ALL ON FUNCTION public.admin_confirm_solana_payment(uuid,text,boolean)
  FROM PUBLIC, anon, authenticated, service_role;

-- Do not re-grant this endpoint until a distinct server-side verifier checks
-- chain provenance and enforces idempotency, then issues a separately scoped
-- trusted confirmation. Do not change mainnet or public-trading flags.
