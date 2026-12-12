-- =====================================================================
-- CCT — Tests adversariaux de rôles sur PostgreSQL jetable.
-- Signé Taktak, 2026-12-05. Exécuté par apply-migrations.sh APRÈS les
-- 39 migrations. Toute régression lève une exception (ON_ERROR_STOP).
-- Données fictives uniquement, créées puis annulées (ROLLBACK).
-- Couvre l'étape 3 de docs/AGENT_HANDOFF.md (2026-10-16) :
--   * SET LOCAL app.guard_bypass='on' ne donne AUCUN pouvoir admin ;
--   * profiles.phone_verified non modifiable par le client ;
--   * rotation d'adresse Solana = vérification remise à zéro ;
--   * non-propriétaire / adresse invalide / anon refusés ;
--   * chemins manuels « payé / crédit / appariement » fermés ;
--   * aucune écriture directe client sur soldes, journal, commandes.
-- =====================================================================
\set ON_ERROR_STOP on

BEGIN;

-- ---------- Données d'essai (superutilisateur) ------------------------
INSERT INTO auth.users (id, email) VALUES
  ('00000000-0000-4000-8000-00000000000a', 'owner@test.invalid'),
  ('00000000-0000-4000-8000-00000000000b', 'other@test.invalid'),
  ('00000000-0000-4000-8000-00000000000c', 'admin@test.invalid');

INSERT INTO public.user_roles (user_id, role)
VALUES ('00000000-0000-4000-8000-00000000000c', 'admin');

INSERT INTO public.merchants
  (id, owner_user_id, business_name, country, status, risk_level,
   settlement_allowed, solana_wallet_address, solana_wallet_verified,
   solana_wallet_verified_at)
VALUES
  ('00000000-0000-4000-8000-0000000000e1',
   '00000000-0000-4000-8000-00000000000a', 'Commerce test', 'CA', 'pending',
   'medium', false, '11111111111111111111111111111111', true, now());

-- ---------- T1 : client + GUC app.guard_bypass ≠ admin ---------------
SAVEPOINT t1;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000000a","role":"authenticated"}', true);
SET LOCAL app.guard_bypass = 'on';
UPDATE public.merchants
   SET status = 'approved', country = 'CU', risk_level = 'low',
       settlement_allowed = true, cuba_redemption_allowed = true,
       owner_user_id = '00000000-0000-4000-8000-00000000000b',
       business_name = 'Nom modifié par le propriétaire'
 WHERE id = '00000000-0000-4000-8000-0000000000e1';
RESET ROLE;
DO $$
DECLARE m public.merchants;
BEGIN
  SELECT * INTO m FROM public.merchants
   WHERE id = '00000000-0000-4000-8000-0000000000e1';
  IF m.status <> 'pending' OR m.country <> 'CA' OR m.risk_level <> 'medium'
     OR m.settlement_allowed OR m.cuba_redemption_allowed
     OR m.owner_user_id <> '00000000-0000-4000-8000-00000000000a' THEN
    RAISE EXCEPTION 'T1 ÉCHEC : un client a modifié un champ protégé du commerçant';
  END IF;
  IF m.business_name <> 'Nom modifié par le propriétaire' THEN
    RAISE EXCEPTION 'T1 ÉCHEC : le propriétaire ne peut plus modifier un champ libre (contrôle positif)';
  END IF;
  RAISE NOTICE 'T1 OK : app.guard_bypass ignoré, champs protégés intacts';
END $$;
RELEASE SAVEPOINT t1;

-- ---------- T2 : phone_verified non forgeable ------------------------
SAVEPOINT t2;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000000a","role":"authenticated"}', true);
SET LOCAL app.guard_bypass = 'on';
DO $$
BEGIN
  UPDATE public.profiles SET phone_verified = true, phone_verified_at = now()
   WHERE id = '00000000-0000-4000-8000-00000000000a';
EXCEPTION WHEN insufficient_privilege OR raise_exception THEN
  NULL; -- refus explicite : acceptable
END $$;
RESET ROLE;
DO $$
BEGIN
  IF (SELECT phone_verified FROM public.profiles
       WHERE id = '00000000-0000-4000-8000-00000000000a') THEN
    RAISE EXCEPTION 'T2 ÉCHEC : un client a marqué son téléphone vérifié';
  END IF;
  RAISE NOTICE 'T2 OK : phone_verified non modifiable par le client';
END $$;
RELEASE SAVEPOINT t2;

-- ---------- T3 : rotation d'adresse par le propriétaire --------------
SAVEPOINT t3;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000000a","role":"authenticated"}', true);
SELECT public.merchant_set_solana_wallet(
  '00000000-0000-4000-8000-0000000000e1',
  'So11111111111111111111111111111111111111112');
RESET ROLE;
DO $$
DECLARE m public.merchants;
BEGIN
  SELECT * INTO m FROM public.merchants
   WHERE id = '00000000-0000-4000-8000-0000000000e1';
  IF m.solana_wallet_address <> 'So11111111111111111111111111111111111111112' THEN
    RAISE EXCEPTION 'T3 ÉCHEC : rotation par le propriétaire refusée';
  END IF;
  IF m.solana_wallet_verified OR m.solana_wallet_verified_at IS NOT NULL THEN
    RAISE EXCEPTION 'T3 ÉCHEC : la vérification de l''ancienne adresse a été conservée';
  END IF;
  RAISE NOTICE 'T3 OK : nouvelle adresse non vérifiée';
END $$;
RELEASE SAVEPOINT t3;

-- ---------- T4/T5 : non-propriétaire et adresse invalide -------------
SAVEPOINT t4;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000000b","role":"authenticated"}', true);
DO $$
BEGIN
  PERFORM public.merchant_set_solana_wallet(
    '00000000-0000-4000-8000-0000000000e1',
    '11111111111111111111111111111111');
  RAISE EXCEPTION 'T4 ÉCHEC : un non-propriétaire a changé l''adresse';
EXCEPTION WHEN insufficient_privilege THEN
  RAISE NOTICE 'T4 OK : non-propriétaire refusé';
END $$;
SELECT set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000000a","role":"authenticated"}', true);
DO $$
BEGIN
  PERFORM public.merchant_set_solana_wallet(
    '00000000-0000-4000-8000-0000000000e1', 'pas-une-adresse-0OIl');
  RAISE EXCEPTION 'T5 ÉCHEC : adresse invalide acceptée';
EXCEPTION WHEN invalid_parameter_value THEN
  RAISE NOTICE 'T5 OK : adresse invalide refusée';
END $$;
RESET ROLE;
RELEASE SAVEPOINT t4;

-- ---------- T6 : contrôle positif admin (le garde n'est pas vide) ----
SAVEPOINT t6;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000000c","role":"authenticated"}', true);
UPDATE public.merchants SET status = 'approved'
 WHERE id = '00000000-0000-4000-8000-0000000000e1';
RESET ROLE;
DO $$
BEGIN
  IF (SELECT status FROM public.merchants
       WHERE id = '00000000-0000-4000-8000-0000000000e1') <> 'approved' THEN
    RAISE EXCEPTION 'T6 ÉCHEC : un administrateur reconnu en base ne peut pas approuver';
  END IF;
  RAISE NOTICE 'T6 OK : admin reconnu par user_roles peut approuver';
END $$;
ROLLBACK TO SAVEPOINT t6;

-- ---------- T7 : privilèges EXECUTE des RPC sensibles ----------------
DO $$
DECLARE
  r record;
  bad text := '';
BEGIN
  FOR r IN
    SELECT * FROM (VALUES
      -- fonction, rôle, attendu
      ('public.confirm_deposit(uuid)',                           'anon',          false),
      ('public.confirm_deposit(uuid)',                           'authenticated', false),
      ('public.confirm_deposit(uuid)',                           'service_role',  false),
      ('public.admin_mark_settlement_paid(uuid,text,text)',      'anon',          false),
      ('public.admin_mark_settlement_paid(uuid,text,text)',      'authenticated', false),
      ('public.admin_mark_settlement_paid(uuid,text,text)',      'service_role',  false),
      ('public.admin_match_webhook_event(uuid,uuid)',            'anon',          false),
      ('public.admin_match_webhook_event(uuid,uuid)',            'authenticated', false),
      ('public.admin_match_webhook_event(uuid,uuid)',            'service_role',  false),
      ('public.mark_solana_wallet_verified(uuid,text)',          'authenticated', false),
      ('public.mark_solana_wallet_verified(uuid,text)',          'service_role',  false),
      ('public.mark_solana_wallet_verified(uuid,text,text)',     'anon',          false),
      ('public.mark_solana_wallet_verified(uuid,text,text)',     'authenticated', false),
      ('public.mark_solana_wallet_verified(uuid,text,text)',     'service_role',  true),
      ('public.record_fraud_event(uuid,text,fraud_severity,text,text,jsonb)', 'anon',          false),
      ('public.record_fraud_event(uuid,text,fraud_severity,text,text,jsonb)', 'authenticated', false),
      ('public.ingest_payment_webhook(text,text,text,text,jsonb,text,numeric,text)', 'anon',          false),
      ('public.ingest_payment_webhook(text,text,text,text,jsonb,text,numeric,text)', 'authenticated', false),
      ('public.ingest_payment_webhook(text,text,text,text,jsonb,text,numeric,text)', 'service_role',  true),
      ('public.merchant_set_solana_wallet(uuid,text)',           'anon',          false),
      ('public.merchant_set_solana_wallet(uuid,text)',           'authenticated', true)
    ) AS t(fn, rol, expected)
  LOOP
    IF has_function_privilege(r.rol, r.fn::regprocedure, 'EXECUTE') IS DISTINCT FROM r.expected THEN
      bad := bad || format(E'\n  %s pour %s : attendu %s', r.fn, r.rol, r.expected);
    END IF;
  END LOOP;
  IF bad <> '' THEN
    RAISE EXCEPTION 'T7 ÉCHEC : privilèges EXECUTE incorrects :%', bad;
  END IF;
  RAISE NOTICE 'T7 OK : 21 contrôles EXECUTE conformes';
END $$;

-- ---------- T8 : aucune écriture directe client sur l'argent ---------
DO $$
DECLARE
  t text;
  p text;
  rol text;
  bad text := '';
BEGIN
  FOREACH rol IN ARRAY ARRAY['anon','authenticated'] LOOP
    FOREACH t IN ARRAY ARRAY['public.wallet_balances','public.token_transactions',
                             'public.orders','public.order_items',
                             'public.merchant_balances','public.refunds',
                             'public.payment_webhook_events'] LOOP
      FOREACH p IN ARRAY ARRAY['INSERT','UPDATE','DELETE'] LOOP
        IF has_table_privilege(rol, t, p) THEN
          bad := bad || format(E'\n  %s %s sur %s', rol, p, t);
        END IF;
      END LOOP;
    END LOOP;
  END LOOP;
  IF bad <> '' THEN
    RAISE EXCEPTION 'T8 ÉCHEC : écritures directes encore permises :%', bad;
  END IF;
  RAISE NOTICE 'T8 OK : aucune écriture directe anon/authenticated sur 7 tables financières';
END $$;


-- ---------- T9 : conditions publiques seulement après approbation ----------
SAVEPOINT t9;
SELECT set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-00000000000c","role":"authenticated"}', true);
UPDATE public.merchants SET status = 'approved'
 WHERE id = '00000000-0000-4000-8000-0000000000e1';
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000000a","role":"authenticated"}', true);
INSERT INTO public.merchant_fulfillment_profiles
  (merchant_id, minimum_order_amount, delivery_fee_amount, fulfillment_modes,
   service_regions, estimated_fulfillment)
VALUES
  ('00000000-0000-4000-8000-0000000000e1', 25, 3.50,
   ARRAY['pickup','delivery'], ARRAY['Havana','Cienfuegos'], '1–2 business days');
SELECT set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000000b","role":"authenticated"}', true);
UPDATE public.merchant_fulfillment_profiles SET delivery_fee_amount = 0
 WHERE merchant_id = '00000000-0000-4000-8000-0000000000e1';
RESET ROLE;
DO $$
BEGIN
  IF (SELECT delivery_fee_amount FROM public.merchant_fulfillment_profiles
       WHERE merchant_id = '00000000-0000-4000-8000-0000000000e1') <> 3.50 THEN
    RAISE EXCEPTION 'T9 ÉCHEC : un non-propriétaire a modifié les conditions';
  END IF;
END $$;
SELECT status AS t9_merchant_status FROM public.merchants WHERE id='00000000-0000-4000-8000-0000000000e1';
SELECT count(*) AS t9_profile_rows_before_anon FROM public.merchant_fulfillment_profiles;
SET LOCAL ROLE anon;
SELECT set_config('request.jwt.claims', '{"role":"anon"}', true);
SELECT count(*) AS anon_approved_merchants FROM public.merchants WHERE id='00000000-0000-4000-8000-0000000000e1';
SELECT count(*) AS anon_fulfillment_profiles FROM public.merchant_fulfillment_profiles;
DO $$
BEGIN
  IF (SELECT count(*) FROM public.merchant_fulfillment_profiles
       WHERE merchant_id = '00000000-0000-4000-8000-0000000000e1') <> 1 THEN
    RAISE EXCEPTION 'T9 ÉCHEC : les conditions du commerçant approuvé ne sont pas publiques';
  END IF;
  RAISE NOTICE 'T9 OK : conditions visibles pour public, écriture propriétaire seulement';
END $$;
RESET ROLE;
ROLLBACK TO SAVEPOINT t9;

-- ---------- T10 : suivi de livraison (2026-12-09, Taktak) -------------
SAVEPOINT t10;
-- Approbation par l'admin C (le garde des champs protégés exige un admin).
SELECT set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000000c","role":"authenticated"}', true);
UPDATE public.merchants SET status = 'approved'
 WHERE id = '00000000-0000-4000-8000-0000000000e1';
INSERT INTO public.orders (id, customer_user_id, merchant_id, total_cct, status) VALUES
  ('00000000-0000-4000-8000-0000000000f1', '00000000-0000-4000-8000-00000000000b',
   '00000000-0000-4000-8000-0000000000e1', 10, 'paid'),
  ('00000000-0000-4000-8000-0000000000f2', '00000000-0000-4000-8000-00000000000b',
   '00000000-0000-4000-8000-0000000000e1', 10, 'pending');

-- Le client (B) ne peut pas faire avancer sa propre commande.
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000000b","role":"authenticated"}', true);
DO $$
BEGIN
  PERFORM public.merchant_advance_order_stage('00000000-0000-4000-8000-0000000000f1', 'delivered');
  RAISE EXCEPTION 'T10 ÉCHEC : le client a marqué sa commande livrée';
EXCEPTION WHEN insufficient_privilege THEN NULL;
END $$;

-- Le propriétaire (A) avance : accepted -> preparing -> delivered.
SELECT set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000000a","role":"authenticated"}', true);
SELECT public.merchant_advance_order_stage('00000000-0000-4000-8000-0000000000f1', 'accepted');
SELECT public.merchant_advance_order_stage('00000000-0000-4000-8000-0000000000f1', 'preparing', '  Commande en préparation  ');
DO $$
BEGIN
  PERFORM public.merchant_advance_order_stage('00000000-0000-4000-8000-0000000000f1', 'accepted');
  RAISE EXCEPTION 'T10 ÉCHEC : retour en arrière accepté';
EXCEPTION WHEN invalid_parameter_value THEN NULL;
END $$;
SELECT public.merchant_advance_order_stage('00000000-0000-4000-8000-0000000000f1', 'delivered');
DO $$
BEGIN
  PERFORM public.merchant_advance_order_stage('00000000-0000-4000-8000-0000000000f1', 'delivery_failed');
  RAISE EXCEPTION 'T10 ÉCHEC : étape ajoutée après clôture';
EXCEPTION WHEN invalid_parameter_value THEN NULL;
END $$;
DO $$
BEGIN
  PERFORM public.merchant_advance_order_stage('00000000-0000-4000-8000-0000000000f2', 'accepted');
  RAISE EXCEPTION 'T10 ÉCHEC : commande non payée avancée';
EXCEPTION WHEN invalid_parameter_value THEN NULL;
END $$;
DO $$
BEGIN
  INSERT INTO public.order_fulfillment_events (order_id, stage, created_by)
  VALUES ('00000000-0000-4000-8000-0000000000f2', 'delivered', auth.uid());
  RAISE EXCEPTION 'T10 ÉCHEC : écriture directe dans le journal';
EXCEPTION WHEN insufficient_privilege THEN NULL;
END $$;

-- Lecture : le client voit ses 3 étapes ; un utilisateur sans lien n'en voit aucune.
SELECT set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000000b","role":"authenticated"}', true);
DO $$
BEGIN
  IF (SELECT count(*) FROM public.order_fulfillment_events
       WHERE order_id = '00000000-0000-4000-8000-0000000000f1') <> 3 THEN
    RAISE EXCEPTION 'T10 ÉCHEC : le client ne voit pas ses 3 étapes';
  END IF;
END $$;
SELECT set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-0000000000dd","role":"authenticated"}', true);
DO $$
BEGIN
  IF (SELECT count(*) FROM public.order_fulfillment_events) <> 0 THEN
    RAISE EXCEPTION 'T10 ÉCHEC : un tiers voit les étapes d''une commande';
  END IF;
END $$;
RESET ROLE;
DO $$
DECLARE o public.orders;
BEGIN
  SELECT * INTO o FROM public.orders WHERE id = '00000000-0000-4000-8000-0000000000f1';
  IF o.status <> 'paid' THEN
    RAISE EXCEPTION 'T10 ÉCHEC : le suivi a modifié le statut financier de la commande';
  END IF;
  IF (SELECT note FROM public.order_fulfillment_events
       WHERE order_id = o.id AND stage = 'preparing') <> 'Commande en préparation' THEN
    RAISE EXCEPTION 'T10 ÉCHEC : note non nettoyée';
  END IF;
  IF (SELECT count(*) FROM public.notifications
       WHERE user_id = '00000000-0000-4000-8000-00000000000b' AND title = 'Order update') <> 3 THEN
    RAISE EXCEPTION 'T10 ÉCHEC : le client n''a pas reçu un avis par étape';
  END IF;
  IF has_function_privilege('anon',
       'public.merchant_advance_order_stage(uuid,public.order_fulfillment_stage,text)', 'EXECUTE') THEN
    RAISE EXCEPTION 'T10 ÉCHEC : anon peut appeler la RPC de suivi';
  END IF;
  RAISE NOTICE 'T10 OK : suivi propriétaire seulement, en avant seulement, payé seulement, lecture parties seulement, statut financier intact, 1 avis par étape';
END $$;
ROLLBACK TO SAVEPOINT t10;


-- ---------- T11 : notifications diffusées en temps réel, RLS intacte (2026-12-11, Taktak)
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime')
     AND NOT EXISTS (SELECT 1 FROM pg_publication_tables
                      WHERE pubname = 'supabase_realtime'
                        AND schemaname = 'public' AND tablename = 'notifications') THEN
    RAISE EXCEPTION 'T11 ÉCHEC : public.notifications absente de la publication supabase_realtime';
  END IF;
  IF NOT (SELECT relrowsecurity FROM pg_class WHERE oid = 'public.notifications'::regclass) THEN
    RAISE EXCEPTION 'T11 ÉCHEC : RLS désactivée sur public.notifications';
  END IF;
END $$;
SAVEPOINT t11;
INSERT INTO public.notifications (user_id, title, message, type)
VALUES ('00000000-0000-4000-8000-00000000000a', 'Privé A', 'ne doit pas fuiter', 'info');
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000000b","role":"authenticated"}', true);
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.notifications WHERE title = 'Privé A') THEN
    RAISE EXCEPTION 'T11 ÉCHEC : un utilisateur lit les notifications d''un autre';
  END IF;
END $$;
SELECT set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000000a","role":"authenticated"}', true);
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.notifications WHERE title = 'Privé A') THEN
    RAISE EXCEPTION 'T11 ÉCHEC : le destinataire ne lit pas sa propre notification';
  END IF;
END $$;
RESET ROLE;
SET LOCAL ROLE anon;
-- Jeton anonyme réaliste : aucun « sub ».
SELECT set_config('request.jwt.claims', '{"role":"anon"}', true);
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.notifications) THEN
    RAISE EXCEPTION 'T11 ÉCHEC : anon lit des notifications';
  END IF;
EXCEPTION WHEN insufficient_privilege THEN NULL;
END $$;
RESET ROLE;
DO $$ BEGIN RAISE NOTICE 'T11 OK : notifications publiées pour le temps réel (si la publication existe), lecture limitée au destinataire, anon exclu'; END $$;
ROLLBACK TO SAVEPOINT t11;


-- ---------- T12 : filtrage des sanctions + garde-fous canadiens (2026-12-11, Taktak)
SAVEPOINT t12;
-- Noms légaux KYC (dossiers créés à l'inscription).
UPDATE public.kyc_cases SET legal_first_name = 'José', legal_last_name = 'Pérez-García'
 WHERE user_id = '00000000-0000-4000-8000-00000000000b';
UPDATE public.kyc_cases SET legal_first_name = 'Marie', legal_last_name = 'Tremblay', status = 'in_review'
 WHERE user_id = '00000000-0000-4000-8000-00000000000a';
UPDATE public.kyc_cases SET status = 'in_review'
 WHERE user_id = '00000000-0000-4000-8000-00000000000b';
-- Commerçant situé à Cuba : le pays ne doit jamais déclencher de correspondance.
UPDATE public.merchants SET country = 'CU'
 WHERE id = '00000000-0000-4000-8000-0000000000e1';

-- a) Normalisation (accents, tirets, casse, espaces).
DO $$
BEGIN
  IF public.sanctions_normalize_name('  José  PÉREZ-García ') <> 'jose perez garcia' THEN
    RAISE EXCEPTION 'T12 ÉCHEC : normalisation incorrecte (%)', public.sanctions_normalize_name('  José  PÉREZ-García ');
  END IF;
END $$;

-- b) Sans liste active : filtrage impossible (jamais « clear » par défaut).
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000000c","role":"authenticated"}', true);
DO $$
BEGIN
  PERFORM public.screen_subject('user', '00000000-0000-4000-8000-00000000000b');
  RAISE EXCEPTION 'T12 ÉCHEC : filtrage sans liste active';
EXCEPTION WHEN object_not_in_prerequisite_state THEN NULL;
END $$;
RESET ROLE;

-- c) Arrêté de 1992 : liste étrangère refusée sans avis juridique.
DO $$
BEGIN
  INSERT INTO public.sanctions_list_versions (source, is_foreign, version_label, source_sha256, active)
  VALUES ('US_OFAC_SDN', true, 'test', repeat('a', 64), true);
  RAISE EXCEPTION 'T12 ÉCHEC : liste étrangère chargée sans avis juridique';
EXCEPTION WHEN insufficient_privilege THEN NULL;
END $$;

-- Liste canadienne fictive de test (aucune donnée réelle).
INSERT INTO public.sanctions_list_versions (id, source, is_foreign, version_label, source_sha256, active)
VALUES ('00000000-0000-4000-8000-00000000c501', 'CA_TEST_LIST', false, 'test-2026-12-11', repeat('b', 64), true);
INSERT INTO public.sanctions_list_entries (version_id, entity_kind, primary_name, aliases)
VALUES ('00000000-0000-4000-8000-00000000c501', 'person', 'Garcia Perez Jose', '{}'),
       ('00000000-0000-4000-8000-00000000c501', 'entity', 'Empresa Ficticia Prohibida', '{"EFP SA"}');

-- d) Un client ne peut ni filtrer, ni lire les listes, ni écrire de résultat.
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000000b","role":"authenticated"}', true);
DO $$
BEGIN
  PERFORM public.screen_subject('user', '00000000-0000-4000-8000-00000000000b');
  RAISE EXCEPTION 'T12 ÉCHEC : un client a lancé un filtrage';
EXCEPTION WHEN insufficient_privilege THEN NULL;
END $$;
DO $$
BEGIN
  PERFORM 1 FROM public.sanctions_list_entries;
  RAISE EXCEPTION 'T12 ÉCHEC : un client lit les entrées de listes';
EXCEPTION WHEN insufficient_privilege THEN NULL;
END $$;
DO $$
BEGIN
  INSERT INTO public.sanctions_screenings (subject_type, subject_id, status, screened_names, list_version_ids)
  VALUES ('user', auth.uid(), 'clear', '{x}', '{}');
  RAISE EXCEPTION 'T12 ÉCHEC : un client a forgé un résultat « clear »';
EXCEPTION WHEN insufficient_privilege THEN NULL;
END $$;
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.sanctions_screenings) OR EXISTS (SELECT 1 FROM public.sanctions_list_versions) THEN
    RAISE EXCEPTION 'T12 ÉCHEC : un client lit des résultats ou versions de listes';
  END IF;
END $$;

-- e) Admin : B correspond (ordre des mots, accents, tiret) ; commerçant à Cuba = clear.
SELECT set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000000c","role":"authenticated"}', true);
SELECT public.screen_subject('user', '00000000-0000-4000-8000-00000000000b');
SELECT public.screen_subject('merchant', '00000000-0000-4000-8000-0000000000e1');
RESET ROLE;
DO $$
BEGIN
  IF (SELECT status FROM public.sanctions_screenings
       WHERE subject_id = '00000000-0000-4000-8000-00000000000b' ORDER BY seq DESC LIMIT 1) <> 'potential_match' THEN
    RAISE EXCEPTION 'T12 ÉCHEC : correspondance non détectée';
  END IF;
  IF (SELECT status FROM public.sanctions_screenings
       WHERE subject_id = '00000000-0000-4000-8000-0000000000e1' ORDER BY seq DESC LIMIT 1) <> 'clear' THEN
    RAISE EXCEPTION 'T12 ÉCHEC : un commerçant à Cuba est signalé pour son pays';
  END IF;
END $$;

-- f) Toujours (réglage désactivé) : une correspondance possible bloque l'approbation KYC.
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000000c","role":"authenticated"}', true);
DO $$
BEGIN
  PERFORM public.approve_kyc_case((SELECT id FROM public.kyc_cases WHERE user_id = '00000000-0000-4000-8000-00000000000b'));
  RAISE EXCEPTION 'T12 ÉCHEC : KYC approuvé malgré une correspondance possible';
EXCEPTION WHEN insufficient_privilege THEN NULL;
END $$;
-- Revue : note obligatoire, puis faux positif → approbation possible.
DO $$
BEGIN
  PERFORM public.review_sanctions_screening(
    (SELECT id FROM public.sanctions_screenings WHERE subject_id = '00000000-0000-4000-8000-00000000000b' LIMIT 1),
    'false_positive', '   ');
  RAISE EXCEPTION 'T12 ÉCHEC : revue sans note acceptée';
EXCEPTION WHEN invalid_parameter_value THEN NULL;
END $$;
SAVEPOINT t12_fp;
SELECT public.review_sanctions_screening(
  (SELECT id FROM public.sanctions_screenings WHERE subject_id = '00000000-0000-4000-8000-00000000000b' LIMIT 1),
  'false_positive', 'Date de naissance et pièce différentes de l''entrée listée');
SELECT public.approve_kyc_case((SELECT id FROM public.kyc_cases WHERE user_id = '00000000-0000-4000-8000-00000000000b'));
ROLLBACK TO SAVEPOINT t12_fp;
-- Confirmé → bloqué.
SELECT public.review_sanctions_screening(
  (SELECT id FROM public.sanctions_screenings WHERE subject_id = '00000000-0000-4000-8000-00000000000b' LIMIT 1),
  'confirmed_match', 'Identité confirmée par revue documentaire');
DO $$
BEGIN
  PERFORM public.approve_kyc_case((SELECT id FROM public.kyc_cases WHERE user_id = '00000000-0000-4000-8000-00000000000b'));
  RAISE EXCEPTION 'T12 ÉCHEC : KYC approuvé malgré une correspondance confirmée';
EXCEPTION WHEN insufficient_privilege THEN NULL;
END $$;

-- g) Réglage activé : sans filtrage « clear », pas d'approbation ; avec, approbation.
RESET ROLE;
UPDATE public.platform_settings SET value = 'true'::jsonb WHERE key = 'sanctions_screening_required';
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000000c","role":"authenticated"}', true);
DO $$
BEGIN
  PERFORM public.approve_kyc_case((SELECT id FROM public.kyc_cases WHERE user_id = '00000000-0000-4000-8000-00000000000a'));
  RAISE EXCEPTION 'T12 ÉCHEC : KYC approuvé sans filtrage alors que le filtrage est exigé';
EXCEPTION WHEN insufficient_privilege THEN NULL;
END $$;
SELECT public.screen_subject('user', '00000000-0000-4000-8000-00000000000a');
SELECT public.approve_kyc_case((SELECT id FROM public.kyc_cases WHERE user_id = '00000000-0000-4000-8000-00000000000a'));
SELECT public.approve_merchant('00000000-0000-4000-8000-0000000000e1');
RESET ROLE;
DO $$
BEGIN
  IF (SELECT status FROM public.kyc_cases WHERE user_id = '00000000-0000-4000-8000-00000000000a') <> 'approved'
     OR (SELECT status FROM public.merchants WHERE id = '00000000-0000-4000-8000-0000000000e1') <> 'approved' THEN
    RAISE EXCEPTION 'T12 ÉCHEC : approbation refusée malgré un filtrage « clear »';
  END IF;
END $$;

-- h) Avec avis juridique enregistré, une liste étrangère devient chargeable.
UPDATE public.platform_settings SET value = 'true'::jsonb WHERE key = 'sanctions_foreign_lists_counsel_approved';
INSERT INTO public.sanctions_list_versions (source, is_foreign, version_label, source_sha256)
VALUES ('US_OFAC_SDN', true, 'test-after-counsel', repeat('c', 64));
DO $$ BEGIN RAISE NOTICE 'T12 OK : listes en service_role seulement, aucune liste étrangère sans avis (Arrêté 1992), noms seulement (pays CU ignoré), correspondance bloque toujours, revue notée, filtrage exigé si réglage actif'; END $$;
ROLLBACK TO SAVEPOINT t12;


-- ---------- T13 : gardes KYC et litiges réellement actives (2026-12-11, Taktak)
SAVEPOINT t13;
DO $$
BEGIN
  IF (SELECT bool_or(prosecdef) FROM pg_proc
       WHERE proname IN ('guard_kyc_admin_fields', 'guard_dispute_admin_fields')
         AND pronamespace = 'public'::regnamespace) THEN
    RAISE EXCEPTION 'T13 ÉCHEC : une garde est encore SECURITY DEFINER (current_user = propriétaire)';
  END IF;
END $$;
UPDATE public.merchants SET status = 'approved'
 WHERE id = '00000000-0000-4000-8000-0000000000e1';
INSERT INTO public.orders (id, customer_user_id, merchant_id, total_cct, status) VALUES
  ('00000000-0000-4000-8000-0000000000d1', '00000000-0000-4000-8000-00000000000b',
   '00000000-0000-4000-8000-0000000000e1', 10, 'paid');

SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000000b","role":"authenticated"}', true);
DO $$
BEGIN
  UPDATE public.kyc_cases SET level = 'enhanced', risk_level = 'low', risk_score = 0, reviewed_at = now()
   WHERE user_id = auth.uid();
  RAISE EXCEPTION 'T13 ÉCHEC : un client a modifié directement son dossier KYC';
EXCEPTION WHEN insufficient_privilege THEN NULL;
END $$;
SELECT public.submit_kyc_case('{"legal_first_name":"Bea","legal_last_name":"Client","level":"basic"}'::jsonb);
DO $$
BEGIN
  INSERT INTO public.disputes (order_id, user_id, merchant_id, status, admin_resolution, reason)
  VALUES ('00000000-0000-4000-8000-0000000000d1', auth.uid(),
          '00000000-0000-4000-8000-0000000000e1', 'resolved', 'forgé', 'x');
  RAISE EXCEPTION 'T13 ÉCHEC : un client a inséré un litige dans un état forgé';
EXCEPTION WHEN insufficient_privilege THEN NULL;
END $$;
SELECT public.open_dispute('00000000-0000-4000-8000-0000000000d1', 'not_received', 'Rien reçu');
SELECT set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-8000-00000000000a","role":"authenticated"}', true);
DO $$
BEGIN
  UPDATE public.disputes SET status = 'rejected', admin_resolution = 'forgé', resolved_at = now(),
         customer_message = 'réécrit'
   WHERE order_id = '00000000-0000-4000-8000-0000000000d1';
  RAISE EXCEPTION 'T13 ÉCHEC : un commerçant a résolu directement un litige';
EXCEPTION WHEN insufficient_privilege THEN NULL;
END $$;
SELECT public.merchant_respond_dispute(
  (SELECT id FROM public.disputes WHERE order_id = '00000000-0000-4000-8000-0000000000d1'),
  'Livré le 2026-12-10, preuve disponible');
RESET ROLE;
DO $$
DECLARE d public.disputes; k public.kyc_cases;
BEGIN
  SELECT * INTO d FROM public.disputes WHERE order_id = '00000000-0000-4000-8000-0000000000d1';
  IF d.status <> 'merchant_responded' OR d.admin_resolution IS NOT NULL
     OR d.customer_message <> 'Rien reçu' THEN
    RAISE EXCEPTION 'T13 ÉCHEC : état du litige incorrect (%/%)', d.status, d.admin_resolution;
  END IF;
  SELECT * INTO k FROM public.kyc_cases WHERE user_id = '00000000-0000-4000-8000-00000000000b';
  IF k.level <> 'basic' OR k.reviewed_at IS NOT NULL OR k.legal_first_name <> 'Bea' THEN
    RAISE EXCEPTION 'T13 ÉCHEC : dossier KYC incorrect (level=%, reviewed_at=%)', k.level, k.reviewed_at;
  END IF;
  RAISE NOTICE 'T13 OK : gardes en SECURITY INVOKER, aucune écriture directe KYC/litiges, RPC submit/open/respond intactes';
END $$;
ROLLBACK TO SAVEPOINT t13;

ROLLBACK;
