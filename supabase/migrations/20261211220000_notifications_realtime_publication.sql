-- =====================================================================
-- CCT — Publier public.notifications pour le temps réel.
-- Signé Taktak, 2026-12-11. NON APPLIQUÉE (porte B-01/B-02).
--
-- Constat (registre Drive « Supabase Exit », 2026-12-11, confirmé dans ce
-- dépôt) : src/components/NotificationsPanel.tsx s'abonne aux INSERT de
-- public.notifications (postgres_changes), mais aucune migration n'ajoute
-- la table à la publication supabase_realtime. Sans elle, aucun événement
-- n'est diffusé : les avis (dont ceux du suivi de livraison) n'apparaissent
-- qu'au rechargement de la page.
--
-- Sécurité : Realtime applique la RLS existante de public.notifications
-- (lecture de ses propres lignes, ou admin — migration 4ad9cb7d…). Aucun
-- privilège n'est accordé ici.
--
-- Portabilité Coolify : sur un PostgreSQL seul (option B), la publication
-- n'existe pas ; la migration ne fait alors rien, et le panneau se rabat
-- sur une relecture périodique.
-- =====================================================================

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    IF NOT EXISTS (
      SELECT 1 FROM pg_publication_tables
       WHERE pubname = 'supabase_realtime'
         AND schemaname = 'public'
         AND tablename = 'notifications'
    ) THEN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
    END IF;
  ELSE
    RAISE NOTICE 'Publication supabase_realtime absente : temps réel indisponible, relecture périodique côté client.';
  END IF;
END
$$;

-- Test obligatoire : scripts/postgres-selfhosted/role-tests.sql, T11.
