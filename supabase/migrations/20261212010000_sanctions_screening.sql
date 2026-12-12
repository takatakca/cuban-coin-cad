-- =====================================================================
-- CCT — Filtrage des listes de sanctions + garde-fous canadiens.
-- Signé Taktak, 2026-12-11. NON APPLIQUÉE (B-01/B-02 ; avis juridique).
-- Dossier : docs/COMPLIANCE_PACKETS_2026-12-11.md §2 ; conception :
-- docs/SANCTIONS_SCREENING.md.
--
-- Ce que fait cette migration :
--   1. Tables de listes (versions + entrées) alimentées par service_role
--      seulement, depuis un fichier officiel importé hors ligne. Aucune
--      connexion à un fournisseur, aucun appel réseau.
--   2. Journal de filtrage en ajout seul (sujet = utilisateur ou commerçant).
--   3. RPC screen_subject (service_role / admin) : correspondance sur les
--      NOMS seulement (nom légal KYC, nom commercial, raison sociale), jamais
--      sur la nationalité ni le pays.
--   4. RPC review_sanctions_screening (admin) : faux positif ou confirmé.
--   5. Garde d'approbation (KYC et commerçant) :
--        * TOUJOURS : une correspondance possible ou confirmée bloque.
--        * SI platform_settings.sanctions_screening_required = true :
--          un filtrage « clear » récent (≤ 90 jours) contre une liste
--          active est exigé. Défaut : false (à activer par Matt après
--          chargement d'une liste et avis juridique).
--   6. Garde-fou de l'Arrêté de 1992 sur les mesures extraterritoriales
--      étrangères (États-Unis) : une liste d'origine étrangère (ex. OFAC)
--      ne peut être chargée que si platform_settings.
--      sanctions_foreign_lists_counsel_approved = true.
-- Aucun effet financier ; ne modifie ni soldes, ni journal, ni règlements.
-- =====================================================================

-- ---------- Réglages (désactivés par défaut) ---------------------------
INSERT INTO public.platform_settings (key, value, description, is_dangerous)
VALUES
  ('sanctions_screening_required', 'false'::jsonb,
   'Exiger un filtrage de sanctions « clear » récent avant toute approbation KYC ou commerçant. Activer seulement après chargement d''une liste officielle et avis juridique.',
   true),
  ('sanctions_foreign_lists_counsel_approved', 'false'::jsonb,
   'Autoriser le chargement de listes de sanctions étrangères (ex. OFAC). Requiert un avis juridique écrit sur l''Arrêté de 1992 sur les mesures extraterritoriales étrangères (États-Unis).',
   true)
ON CONFLICT (key) DO NOTHING;

-- ---------- Normalisation des noms ---------------------------------------
CREATE OR REPLACE FUNCTION public.sanctions_normalize_name(p text)
RETURNS text
LANGUAGE sql IMMUTABLE PARALLEL SAFE
SET search_path = public
AS $$
  SELECT nullif(btrim(regexp_replace(
           regexp_replace(
             translate(lower(coalesce(p, '')),
               'àáâãäåāăąçćčďèéêëēėęěìíîïīįñńňòóôõöøōőùúûüūůűųýÿžźżšśłß',
               'aaaaaaaaacccdeeeeeeeeiiiiiinnnoooooooouuuuuuuuyyzzzssls'),
             '[^a-z0-9 ]', ' ', 'g'),
           '\s+', ' ', 'g')), '')
$$;

-- ---------- Listes -------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.sanctions_list_versions (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source        text NOT NULL CHECK (source ~ '^[A-Z]{2}_[A-Z0-9_]+$'),
  is_foreign    boolean NOT NULL,           -- false = canadienne ou ONU
  version_label text NOT NULL,
  published_at  date,
  source_sha256 text NOT NULL CHECK (source_sha256 ~ '^[0-9a-f]{64}$'),
  active        boolean NOT NULL DEFAULT false,
  loaded_at     timestamptz NOT NULL DEFAULT now(),
  loaded_by     text NOT NULL DEFAULT current_user,
  UNIQUE (source, version_label)
);

CREATE TABLE IF NOT EXISTS public.sanctions_list_entries (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  version_id      uuid NOT NULL REFERENCES public.sanctions_list_versions(id) ON DELETE RESTRICT,
  entity_kind     text NOT NULL CHECK (entity_kind IN ('person', 'entity')),
  primary_name    text NOT NULL,
  aliases         text[] NOT NULL DEFAULT '{}',
  program         text,
  external_ref    text,
  normalized_names text[] NOT NULL DEFAULT '{}'
);
CREATE INDEX IF NOT EXISTS sanctions_list_entries_names_gin
  ON public.sanctions_list_entries USING gin (normalized_names);

CREATE OR REPLACE FUNCTION public.sanctions_entries_normalize()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  NEW.normalized_names := ARRAY(
    SELECT DISTINCT n FROM (
      SELECT public.sanctions_normalize_name(x) AS n
        FROM unnest(array_prepend(NEW.primary_name, NEW.aliases)) AS x
    ) s WHERE n IS NOT NULL);
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS sanctions_entries_normalize ON public.sanctions_list_entries;
CREATE TRIGGER sanctions_entries_normalize
  BEFORE INSERT OR UPDATE ON public.sanctions_list_entries
  FOR EACH ROW EXECUTE FUNCTION public.sanctions_entries_normalize();

-- Garde-fou de l'Arrêté de 1992 : aucune liste étrangère sans avis juridique.
CREATE OR REPLACE FUNCTION public.sanctions_guard_foreign_list()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NEW.is_foreign AND coalesce(
       (SELECT value = 'true'::jsonb FROM public.platform_settings
         WHERE key = 'sanctions_foreign_lists_counsel_approved'), false) IS NOT TRUE THEN
    RAISE EXCEPTION 'foreign sanctions list % refused: counsel approval required (Foreign Extraterritorial Measures (United States) Order, 1992)',
      NEW.source USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS sanctions_guard_foreign_list ON public.sanctions_list_versions;
CREATE TRIGGER sanctions_guard_foreign_list
  BEFORE INSERT OR UPDATE ON public.sanctions_list_versions
  FOR EACH ROW EXECUTE FUNCTION public.sanctions_guard_foreign_list();

-- ---------- Journal de filtrage (ajout seul) -----------------------------
CREATE TABLE IF NOT EXISTS public.sanctions_screenings (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  -- Ordre d'écriture strict : now() est constant dans une transaction, donc
  -- created_at ne suffit pas à désigner le dernier résultat d'un sujet.
  seq              bigint GENERATED ALWAYS AS IDENTITY UNIQUE,
  subject_type     text NOT NULL CHECK (subject_type IN ('user', 'merchant')),
  subject_id       uuid NOT NULL,
  status           text NOT NULL CHECK (status IN ('clear', 'potential_match', 'confirmed_match')),
  screened_names   text[] NOT NULL,
  matched_entry_ids uuid[] NOT NULL DEFAULT '{}',
  list_version_ids uuid[] NOT NULL,
  review_of        uuid REFERENCES public.sanctions_screenings(id),
  review_note      text CHECK (review_note IS NULL OR char_length(review_note) <= 1000),
  created_by       uuid,
  created_at       timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS sanctions_screenings_subject_idx
  ON public.sanctions_screenings (subject_type, subject_id, seq DESC);

ALTER TABLE public.sanctions_list_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sanctions_list_entries  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sanctions_screenings    ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.sanctions_list_versions, public.sanctions_list_entries,
  public.sanctions_screenings FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.sanctions_list_versions, public.sanctions_screenings TO authenticated;
GRANT ALL ON TABLE public.sanctions_list_versions, public.sanctions_list_entries,
  public.sanctions_screenings TO service_role;

-- Lecture réservée aux admins (les entrées de listes ne sont jamais exposées au navigateur).
DROP POLICY IF EXISTS "admins read sanctions list versions" ON public.sanctions_list_versions;
CREATE POLICY "admins read sanctions list versions" ON public.sanctions_list_versions
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
DROP POLICY IF EXISTS "admins read sanctions screenings" ON public.sanctions_screenings;
CREATE POLICY "admins read sanctions screenings" ON public.sanctions_screenings
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- ---------- Noms d'un sujet (jamais le pays) -----------------------------
CREATE OR REPLACE FUNCTION public.sanctions_subject_names(p_subject_type text, p_subject_id uuid)
RETURNS text[]
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT ARRAY(SELECT DISTINCT n FROM (
    SELECT public.sanctions_normalize_name(concat_ws(' ', k.legal_first_name, k.legal_last_name)) AS n
      FROM public.kyc_cases k
     WHERE p_subject_type = 'user' AND k.user_id = p_subject_id
    UNION ALL
    SELECT public.sanctions_normalize_name(m.business_name)
      FROM public.merchants m WHERE p_subject_type = 'merchant' AND m.id = p_subject_id
    UNION ALL
    SELECT public.sanctions_normalize_name(m.legal_business_name)
      FROM public.merchants m WHERE p_subject_type = 'merchant' AND m.id = p_subject_id
    UNION ALL
    SELECT public.sanctions_normalize_name(concat_ws(' ', k.legal_first_name, k.legal_last_name))
      FROM public.merchants m JOIN public.kyc_cases k ON k.user_id = m.owner_user_id
     WHERE p_subject_type = 'merchant' AND m.id = p_subject_id
  ) s WHERE n IS NOT NULL)
$$;
REVOKE ALL ON FUNCTION public.sanctions_subject_names(text, uuid) FROM PUBLIC, anon, authenticated;

-- Correspondance : nom identique après normalisation, OU tous les mots
-- (≥ 2) d'un nom listé présents dans le nom filtré (ordre indifférent).
CREATE OR REPLACE FUNCTION public.screen_subject(p_subject_type text, p_subject_id uuid)
RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid      uuid := auth.uid();
  v_names    text[];
  v_versions uuid[];
  v_matches  uuid[];
  v_id       uuid;
BEGIN
  -- SECURITY DEFINER : current_user est le propriétaire ; seul le jeton fait foi.
  IF auth.role() IS DISTINCT FROM 'service_role' AND NOT public.has_role(v_uid, 'admin') THEN
    RAISE EXCEPTION 'only admins or the service role can screen' USING ERRCODE = '42501';
  END IF;
  IF p_subject_type NOT IN ('user', 'merchant') THEN
    RAISE EXCEPTION 'unknown subject type' USING ERRCODE = '22023';
  END IF;

  SELECT array_agg(id) INTO v_versions FROM public.sanctions_list_versions WHERE active;
  IF v_versions IS NULL THEN
    RAISE EXCEPTION 'no active sanctions list loaded' USING ERRCODE = '55000';
  END IF;

  v_names := public.sanctions_subject_names(p_subject_type, p_subject_id);
  IF coalesce(array_length(v_names, 1), 0) = 0 THEN
    RAISE EXCEPTION 'subject has no legal name to screen' USING ERRCODE = '22023';
  END IF;

  SELECT coalesce(array_agg(DISTINCT e.id), '{}') INTO v_matches
    FROM public.sanctions_list_entries e
    CROSS JOIN LATERAL unnest(e.normalized_names) AS listed(n)
    CROSS JOIN LATERAL unnest(v_names) AS subj(n)
   WHERE e.version_id = ANY (v_versions)
     AND (listed.n = subj.n
          OR (array_length(string_to_array(listed.n, ' '), 1) >= 2
              AND string_to_array(listed.n, ' ') <@ string_to_array(subj.n, ' ')));

  INSERT INTO public.sanctions_screenings
    (subject_type, subject_id, status, screened_names, matched_entry_ids, list_version_ids, created_by)
  VALUES (p_subject_type, p_subject_id,
          CASE WHEN cardinality(v_matches) > 0 THEN 'potential_match' ELSE 'clear' END,
          v_names, v_matches, v_versions, v_uid)
  RETURNING id INTO v_id;
  RETURN v_id;
END $$;
REVOKE ALL ON FUNCTION public.screen_subject(text, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.screen_subject(text, uuid) TO authenticated, service_role;

-- Revue humaine d'une correspondance possible : faux positif ou confirmé.
CREATE OR REPLACE FUNCTION public.review_sanctions_screening(
  p_screening_id uuid, p_decision text, p_note text)
RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_uid uuid := auth.uid();
  s     public.sanctions_screenings;
  v_id  uuid;
BEGIN
  IF NOT public.has_role(v_uid, 'admin') THEN
    RAISE EXCEPTION 'admin only' USING ERRCODE = '42501';
  END IF;
  IF p_decision NOT IN ('false_positive', 'confirmed_match') THEN
    RAISE EXCEPTION 'decision must be false_positive or confirmed_match' USING ERRCODE = '22023';
  END IF;
  IF nullif(btrim(coalesce(p_note, '')), '') IS NULL THEN
    RAISE EXCEPTION 'a review note is required' USING ERRCODE = '22023';
  END IF;
  SELECT * INTO s FROM public.sanctions_screenings WHERE id = p_screening_id;
  IF NOT FOUND OR s.status <> 'potential_match' THEN
    RAISE EXCEPTION 'only a potential match can be reviewed' USING ERRCODE = '22023';
  END IF;
  INSERT INTO public.sanctions_screenings
    (subject_type, subject_id, status, screened_names, matched_entry_ids, list_version_ids,
     review_of, review_note, created_by)
  VALUES (s.subject_type, s.subject_id,
          CASE p_decision WHEN 'false_positive' THEN 'clear' ELSE 'confirmed_match' END,
          s.screened_names, s.matched_entry_ids, s.list_version_ids,
          s.id, btrim(p_note), v_uid)
  RETURNING id INTO v_id;
  INSERT INTO public.admin_audit_logs (admin_user_id, action, target_table, target_id)
  VALUES (v_uid, 'sanctions_review_' || p_decision, 'sanctions_screenings', s.id);
  RETURN v_id;
END $$;
REVOKE ALL ON FUNCTION public.review_sanctions_screening(uuid, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.review_sanctions_screening(uuid, text, text) TO authenticated;

-- ---------- Garde d'approbation -----------------------------------------
CREATE OR REPLACE FUNCTION public.sanctions_approval_allowed(p_subject_type text, p_subject_id uuid)
RETURNS boolean
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_last     public.sanctions_screenings;
  v_required boolean := coalesce(
    (SELECT value = 'true'::jsonb FROM public.platform_settings
      WHERE key = 'sanctions_screening_required'), false);
BEGIN
  SELECT * INTO v_last FROM public.sanctions_screenings
   WHERE subject_type = p_subject_type AND subject_id = p_subject_id
   ORDER BY seq DESC LIMIT 1;
  -- Toujours : une correspondance connue bloque.
  IF FOUND AND v_last.status <> 'clear' THEN
    RETURN false;
  END IF;
  IF NOT v_required THEN
    RETURN true;
  END IF;
  RETURN FOUND
     AND v_last.created_at >= now() - interval '90 days'
     AND EXISTS (SELECT 1 FROM public.sanctions_list_versions v
                  WHERE v.active AND v.id = ANY (v_last.list_version_ids));
END $$;
REVOKE ALL ON FUNCTION public.sanctions_approval_allowed(text, uuid) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.sanctions_guard_merchant_approval()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.status::text = 'approved' AND OLD.status::text IS DISTINCT FROM 'approved'
     AND NOT public.sanctions_approval_allowed('merchant', NEW.id) THEN
    RAISE EXCEPTION 'approval blocked by sanctions screening (merchant)' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION public.sanctions_guard_kyc_approval()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.status::text = 'approved' AND OLD.status::text IS DISTINCT FROM 'approved'
     AND NOT public.sanctions_approval_allowed('user', NEW.user_id) THEN
    RAISE EXCEPTION 'approval blocked by sanctions screening (user)' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END $$;

REVOKE ALL ON FUNCTION public.sanctions_guard_merchant_approval(), public.sanctions_guard_kyc_approval()
  FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS sanctions_guard_merchant_approval ON public.merchants;
CREATE TRIGGER sanctions_guard_merchant_approval
  BEFORE UPDATE OF status ON public.merchants
  FOR EACH ROW EXECUTE FUNCTION public.sanctions_guard_merchant_approval();
DROP TRIGGER IF EXISTS sanctions_guard_kyc_approval ON public.kyc_cases;
CREATE TRIGGER sanctions_guard_kyc_approval
  BEFORE UPDATE OF status ON public.kyc_cases
  FOR EACH ROW EXECUTE FUNCTION public.sanctions_guard_kyc_approval();

-- Tests obligatoires : scripts/postgres-selfhosted/role-tests.sql, T12.
