-- =====================================================================
-- CCT — Couche de compatibilité minimale « Supabase » pour PostgreSQL
-- auto-hébergé (cible Coolify, ADR-016). Signé Taktak, 2026-12-05.
--
-- BUT : permettre d'appliquer et de TESTER les migrations existantes
-- (supabase/migrations/*.sql) sur un PostgreSQL 16 vierge, sans
-- service Supabase, afin de :
--   1. prouver que les 39 migrations s'appliquent dans l'ordre ;
--   2. exécuter les contrôles de rôles/privilèges (preflight) ;
--   3. lister exactement ce que la cible Coolify doit fournir.
--
-- Ce fichier reproduit UNIQUEMENT le contrat dont dépendent les
-- migrations : rôles anon/authenticated/service_role, schéma auth,
-- table auth.users (colonnes réellement lues), fonctions auth.uid(),
-- auth.role(), auth.jwt() — mêmes définitions de lecture des claims
-- que Supabase (GUC request.jwt.claims posée par la passerelle API).
--
-- CE N'EST PAS un service d'authentification. En production Coolify,
-- ces objets doivent être fournis par la passerelle/identité approuvée
-- (contrat TAKATAK `cct`), jamais par ce fichier tel quel.
-- Ne jamais exécuter sur une base contenant des données réelles.
-- =====================================================================

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
    CREATE ROLE anon NOLOGIN NOINHERIT;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    CREATE ROLE authenticated NOLOGIN NOINHERIT;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'service_role') THEN
    CREATE ROLE service_role NOLOGIN NOINHERIT BYPASSRLS;
  END IF;
END
$$;

CREATE SCHEMA IF NOT EXISTS auth;
CREATE SCHEMA IF NOT EXISTS extensions;

-- pgcrypto : gen_random_bytes/digest éventuels ; gen_random_uuid est natif en PG13+.
CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;

-- Supabase place `extensions` dans le search_path : les migrations
-- appellent gen_random_bytes() sans préfixe. La base Coolify doit
-- reproduire ce réglage (exigence C-03 de docs/POSTGRES_COOLIFY_MIGRATION.md).
DO $$
BEGIN
  EXECUTE format('ALTER DATABASE %I SET search_path = public, extensions',
                 current_database());
END
$$;
SET search_path = public, extensions;

GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

-- PIRE CAS volontaire : Supabase accorde par défaut ALL sur les tables,
-- séquences et fonctions de public à anon/authenticated/service_role
-- (et PostgreSQL accorde EXECUTE à PUBLIC sur toute fonction). Le banc
-- reproduit ce comportement pour que les migrations soient testées
-- comme sur la base Supabase actuelle : chaque REVOKE doit être explicite.
-- La cible Coolify devrait NE PAS reproduire ces défauts (C-04).
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT ALL ON TABLES TO anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT ALL ON SEQUENCES TO anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public
  GRANT EXECUTE ON FUNCTIONS TO anon, authenticated, service_role;
GRANT USAGE ON SCHEMA auth TO anon, authenticated, service_role;
GRANT USAGE ON SCHEMA extensions TO anon, authenticated, service_role;

-- Colonnes effectivement lues par les migrations CCT
-- (new.email, new.email_confirmed_at, new.raw_user_meta_data, created_at).
CREATE TABLE IF NOT EXISTS auth.users (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email               text UNIQUE,
  phone               text,
  email_confirmed_at  timestamptz,
  phone_confirmed_at  timestamptz,
  raw_user_meta_data  jsonb NOT NULL DEFAULT '{}'::jsonb,
  raw_app_meta_data   jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at          timestamptz NOT NULL DEFAULT now(),
  updated_at          timestamptz NOT NULL DEFAULT now()
);

-- Même sémantique que Supabase : claims JSON posés par la passerelle
-- (SET LOCAL request.jwt.claims = '{"sub": "...", "role": "..."}').
CREATE OR REPLACE FUNCTION auth.jwt() RETURNS jsonb
LANGUAGE sql STABLE AS $$
  SELECT coalesce(
    nullif(current_setting('request.jwt.claim', true), ''),
    nullif(current_setting('request.jwt.claims', true), '')
  )::jsonb
$$;

CREATE OR REPLACE FUNCTION auth.uid() RETURNS uuid
LANGUAGE sql STABLE AS $$
  SELECT coalesce(
    nullif(current_setting('request.jwt.claim.sub', true), ''),
    (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub')
  )::uuid
$$;

CREATE OR REPLACE FUNCTION auth.role() RETURNS text
LANGUAGE sql STABLE AS $$
  SELECT coalesce(
    nullif(current_setting('request.jwt.claim.role', true), ''),
    (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role')
  )::text
$$;

GRANT EXECUTE ON FUNCTION auth.uid(), auth.role(), auth.jwt()
  TO anon, authenticated, service_role;

-- Supabase crée une publication logique vide « supabase_realtime » que le
-- service Realtime lit (ajouté 2026-12-11, Taktak, test T11). Sur un
-- PostgreSQL seul (option B), elle n'existe pas : la migration
-- 20261211220000 est alors sans effet, ce que le banc vérifie aussi.
DO $$
BEGIN
  IF current_setting('cct.harness_without_realtime', true) IS DISTINCT FROM 'on'
     AND NOT EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    CREATE PUBLICATION supabase_realtime;
  END IF;
END
$$;
