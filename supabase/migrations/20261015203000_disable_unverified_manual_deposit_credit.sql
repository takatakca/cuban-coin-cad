-- FINANCIAL RELEASE GATE: an administrator clicking "Confirm" is not a
-- bank/PSP settlement proof. The legacy confirm_deposit(uuid) RPC instantly
-- credits the customer token wallet and writes purchase_credit without
-- authenticated bank evidence. Revoke ALL exposed API execution, including
-- service_role; retain original SQL/ledger history for independent audit.
--
-- A provider-native, verified signed event adapter plus double-entry
-- reconciliation must exist before any separate trusted confirmation
-- mechanism is released. This migration does not switch on PSP auto-credit.
REVOKE ALL ON FUNCTION public.confirm_deposit(uuid)
  FROM PUBLIC, anon, authenticated, service_role;

-- Older admin reconciliation procedures may still record notes, event
-- matching, or rejection/in-review states. They MUST NOT mint token
-- balances or claim confirmed payment without proven funds.
-- Acceptance: admin/client/service role direct confirm_deposit => permission
-- denied; verified deposits and customer balances unchanged.
