-- =====================================================================
-- CCT — Réparer les gardes KYC et litiges qui ne se déclenchaient jamais.
-- Signé Taktak, 2026-12-11. NON APPLIQUÉE (B-01/B-02).
--
-- Constat (banc PostgreSQL 16, 2026-12-11) :
--   guard_kyc_admin_fields() et guard_dispute_admin_fields() sont
--   SECURITY DEFINER et testent « current_user IN ('authenticated','anon') ».
--   Dans une fonction définisseur, current_user vaut le PROPRIÉTAIRE de la
--   fonction : la condition est toujours fausse, les gardes ne font rien.
--   Prouvé : un client modifie directement son propre dossier KYC
--   (level → enhanced, risk_level, risk_score, reviewed_by, reviewed_at)
--   tant qu'il est not_started/rejected — y compris repasser un
--   risk_level 'blocked' à 'low', que les RPC financières consultent.
--   Même défaut côté litiges : le commerçant propriétaire peut écrire
--   directement status, admin_resolution, resolved_at et réécrire le
--   message du client ; un client peut insérer un litige dans n'importe
--   quel état.
--
-- Correctif :
--   1. Les deux gardes redeviennent SECURITY INVOKER (intention d'origine :
--      current_user = rôle de l'appelant ; les RPC définisseurs
--      submit_kyc_case, approve/reject_kyc_case, open_dispute,
--      merchant_respond_dispute, resolve_dispute s'exécutent en
--      propriétaire et ne sont pas touchées).
--   2. Défense en profondeur : plus aucune écriture directe du navigateur
--      sur kyc_cases et disputes (l'application n'écrit que par ces RPC ;
--      vérifié dans src/). La lecture reste régie par la RLS existante.
--   3. open_dispute réparée (voir plus bas) : elle échouait à chaque appel.
-- =====================================================================

ALTER FUNCTION public.guard_kyc_admin_fields() SECURITY INVOKER;
ALTER FUNCTION public.guard_dispute_admin_fields() SECURITY INVOKER;

-- REVOKE au niveau table retire aussi les privilèges par colonne.
REVOKE INSERT, UPDATE, DELETE ON TABLE public.kyc_cases, public.disputes
  FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.kyc_cases, public.disputes TO authenticated;


-- 3. open_dispute échouait toujours : il passait la commande à 'disputed',
--    valeur absente de l'énumération order_status (pending, paid, fulfilled,
--    cancelled, refunded) → « invalid input value for enum ». Aucun litige
--    ne pouvait être ouvert. Correctif minimal, sans effet financier : la RPC
--    ne modifie plus le statut de la commande (le litige porte son propre
--    état). Ajouter 'disputed' à l'énumération changerait toutes les règles
--    financières qui lisent orders.status : à décider séparément.
CREATE OR REPLACE FUNCTION public.open_dispute(p_order_id uuid, p_reason text, p_message text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_user uuid := auth.uid(); v_order record; v_id uuid; v_existing int;
begin
  if v_user is null then raise exception 'Not authenticated'; end if;
  select * into v_order from public.orders where id = p_order_id;
  if not found or v_order.customer_user_id <> v_user then raise exception 'Order not found'; end if;
  select count(*) into v_existing from public.disputes
    where order_id = p_order_id and status in ('open','merchant_responded','admin_review');
  if v_existing > 0 then raise exception 'Dispute already open'; end if;

  insert into public.disputes(order_id,user_id,merchant_id,reason,customer_message)
    values (p_order_id, v_user, v_order.merchant_id, p_reason, p_message)
    returning id into v_id;

  insert into public.notifications(user_id,title,message,type)
    values (v_user,'Dispute opened','Your dispute has been opened.','info');
  insert into public.notifications(user_id,title,message,type)
    select m.owner_user_id,'Dispute opened','A customer opened a dispute on an order.','warning'
    from public.merchants m where m.id = v_order.merchant_id;
  return v_id;
end; $function$;

-- Tests obligatoires : scripts/postgres-selfhosted/role-tests.sql, T13.
