-- FINANCIAL RELEASE GATE: a typed payment reference is NOT evidence that
-- a bank, PSP or authorized Cuba settlement partner actually paid a merchant.
-- The legacy admin_mark_settlement_paid RPC checks length >= 6 and an admin
-- role, but does not independently authenticate the external payment.
--
-- To avoid recording fictional external payouts, revoke access from ALL
-- exposed API roles, including service_role, until a trusted provider
-- settlement verification adapter and regulatory approvals are delivered.
-- The previous debit/journal implementation is retained for audited review
-- and future provider-integrated server use; no data is erased.
REVOKE ALL ON FUNCTION public.admin_mark_settlement_paid(uuid,text,text)
  FROM PUBLIC, anon, authenticated, service_role;

-- No bypass through the legacy identity: the privileged definer function
-- is still owned by the migration/database owner, which must never expose
-- a general-purpose RPC that simply accepts a human-entered reference.
--
-- Rollout acceptance:
-- authenticated admin RPC -> permission denied
-- service_role direct RPC -> permission denied
-- existing approved requests, held reserves and finance history unchanged
-- "Mark paid" UI removed: only verified financial partner confirmation
-- may create the paid-state event in a separate explicitly reviewed release.
