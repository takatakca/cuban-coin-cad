-- =====================================================================
-- CCT — Fermer les dernières écritures directes navigateur sur des
-- tables financières. Signé Taktak, 2026-12-05. NON APPLIQUÉE.
--
-- Constat (banc PostgreSQL 16, scripts/postgres-selfhosted, test T8) :
-- après les 16 migrations d'octobre, anon/authenticated conservent
-- encore les privilèges de table INSERT/UPDATE/DELETE hérités des
-- défauts Supabase sur :
--   * public.merchant_balances      — politique « admins manage … » ALL
--   * public.payment_webhook_events — politique « admins manage … » ALL
--   * public.refunds (DELETE)       — politique « admins manage refunds » ALL
-- La RLS limite ces écritures aux administrateurs, mais une session
-- admin dans le navigateur pouvait donc :
--   - modifier directement un solde commerçant, hors journal ;
--   - insérer ou passer à « processed/matched » un événement de
--     paiement sans preuve fournisseur (contourne la fermeture de
--     admin_match_webhook_event du 2026-10-15) ;
--   - supprimer une ligne de remboursement (preuve d'audit).
-- Aucun code client n'écrit dans ces tables (lecture seule dans
-- src/routes/admin.tsx, SettlementsTab, MerchantSettlementSection,
-- activity.ts, orders.$orderId.tsx) ; la route webhook serveur utilise
-- service_role, qui n'est pas touché ici.
-- =====================================================================

REVOKE INSERT, UPDATE, DELETE
  ON TABLE public.merchant_balances, public.payment_webhook_events
  FROM PUBLIC, anon, authenticated;

REVOKE DELETE ON TABLE public.refunds FROM PUBLIC, anon, authenticated;

-- Lecture inchangée : la RLS existante décide toujours qui voit quoi.
GRANT SELECT ON TABLE public.merchant_balances, public.payment_webhook_events,
  public.refunds TO authenticated;

-- Tests obligatoires au déploiement (scripts/postgres-selfhosted/role-tests.sql, T8) :
--   authenticated (même admin) INSERT/UPDATE merchant_balances        -> 42501
--   authenticated (même admin) INSERT/UPDATE payment_webhook_events   -> 42501
--   authenticated (même admin) DELETE refunds                         -> 42501
--   service_role ingestion webhook et RPC de règlement                -> inchangés
