## Dependency inventory refresh — 2026-12-10 (PR #5)

Current source dependencies are now inventoried automatically by `scripts/postgres-selfhosted/inventory-supabase-dependencies.mjs` in CI. Run #291 reported 45 Supabase client/server integration files, 5 service/admin-client files, 43 RPC names (all present in committed migrations), 43 relations, 7 auth methods, 1 Realtime consumer, 0 Storage consumers, and one relation not defined in migrations: `mcp_access_logs` (already treated as optional/unconfigured by the admin UI). Full decision-neutral evidence: `docs/B01_B02_DEPENDENCY_INVENTORY_2026-12-10.md`.

**Décision 2026-12-12 — B-01 résolu par Taktak sous autorité permanente de Matt : option A.** Le LIVE initial utilisera PostgreSQL auto-hébergé sur Coolify avec la couche compatible Supabase nécessaire à l'auth, PostgREST/RPC, RLS et Realtime. Le choix réduit le risque de migration en conservant le contrat déjà testé. B-02 reste ouvert : accès au service réel et sauvegarde restaurable testée avant migration.

## Post-merge status — 2026-12-06

PR #1 has been merged into `main` as `c4b69d0358b8a3321fe27af65bd836b877cae246`. The branch contains 39 migrations and T1–T9; exact PR CI #259 passed the PostgreSQL 16 disposable harness and app build. This still does not migrate or prove the real Coolify database. B-01 and B-02 remain owner gates; no deployment was made.


## Mise à jour — 2026-12-06 (après ajout marketplace)

- La branche PR #1 contient maintenant **39 migrations**, dont `20261206100000_merchant_fulfillment_profiles.sql` (conditions de livraison/commerçant). Le banc CI PostgreSQL 16 a réussi sur le SHA code `8ea4deec9b636c073da19ef12b37b4a353c60911`, run #254 : migrations, rôles T1–T9, preflight, réconciliation et refus d'une base non jetable.
- T9 vérifie que les conditions sont publiques pour un commerçant approuvé et modifiables uniquement par le propriétaire. Cette migration n'est pas appliquée à une vraie base.
- PR #1 reste brouillon/non fusionnée. Choix A/B de Matt (B-01), accès au service PostgreSQL Coolify existant et sauvegarde restaurable (B-02) restent requis. Pas de migration LIVE ni de déploiement.
- Un autre point propriétaire P0 est documenté dans TASK_QUEUE et AGENT_HANDOFF : la spécification Drive historique du token CUBA (1 milliard, 9 décimales) diverge du modèle CCT/CCPT fermé du README/ADR GitHub. Aucun mint/mainnet/liquidité avant confirmation écrite de Matt et validations réglementaires.

# CCT — Passage à PostgreSQL auto-hébergé sur Coolify

_Rédigé le 2026-12-05 par Taktak. Fondé sur le code de `main` (7d5a9b1) et sur
un banc d'essai réellement exécuté, pas sur des suppositions. MongoDB interdit ;
WordPress hors sujet._

## 1. Ce qui est prouvé aujourd'hui

Le banc `scripts/postgres-selfhosted/` applique **les 38 migrations** du dépôt,
dans l'ordre, sur un **PostgreSQL 16 vierge** (pas de service Supabase), puis
exécute 8 tests adversariaux de rôles, le preflight financier et la
réconciliation du grand livre. Résultat local du 2026-12-05 : tout passe
(voir § 5). Le même banc tourne désormais en CI (job `postgres_harness`,
service `postgres:16`), sur chaque PR et chaque poussée sur `main`.

C'est la **première exécution réelle** des 16 migrations financières d'octobre
sur un moteur PostgreSQL : jusqu'ici elles n'avaient été vérifiées qu'en
lecture du code source.

Ce banc **ne remplace pas** l'application sur la vraie base : il ne contient
aucune donnée historique (soldes, règlements payés, doublons éventuels) que les
migrations pourraient refuser.

## 2. Ce que la base Coolify doit fournir (exigences tirées du banc)

| Code | Exigence | Pourquoi | Preuve |
| --- | --- | --- | --- |
| C-01 | Rôles `anon`, `authenticated`, `service_role` (NOLOGIN) ; `service_role` BYPASSRLS | 134 instructions GRANT/REVOKE et 120 politiques RLS les nomment | `00_supabase_compat.sql` |
| C-02 | Schéma `auth` avec `auth.users` (id, email, email_confirmed_at, raw_user_meta_data, created_at) et fonctions `auth.uid()`, `auth.role()`, `auth.jwt()` lisant `request.jwt.claims` | 283 appels `auth.uid()`, 39 clés étrangères vers `auth.users`, 3 déclencheurs sur `auth.users` (création de profil, limites, KYC, synchro courriel) | idem |
| C-03 | `search_path = public, extensions` au niveau de la base, extension `pgcrypto` dans `extensions` | `gen_random_bytes()` est appelé sans préfixe (migration 2026-06-21) — échec sinon, constaté au banc | idem |
| C-04 | Ne **pas** reproduire les privilèges par défaut Supabase (ALL à anon/authenticated) | Le banc teste le pire cas (défauts Supabase) ; une base Coolify sans ces défauts est plus sûre | `00_supabase_compat.sql` |
| C-05 | Une passerelle qui vérifie le jeton d'identité et pose `request.jwt.claims` (`sub`, `role`) **par transaction** | Toute la sécurité (RLS, `guard_bypass`, RPC) repose sur ces claims ; ne jamais les laisser écrire par le navigateur | — |
| C-06 | Sauvegarde restaurable **testée** avant toute migration | Règle ADR-016 | à faire |

## 3. Ce que le code applicatif utilise de Supabase

Relevé dans `src/` le 2026-12-05 :

- **47 fichiers** importent le client Supabase.
- **43 RPC** appelées par `supabase.rpc(...)` — toutes existent dans les migrations.
- **43 tables** lues ou écrites par `supabase.from(...)` — 41 existent ;
  - `marketplace_listings` **n'existe dans aucune migration** : l'outil MCP
    `list_marketplace_listings` échouait toujours. **Corrigé** dans cette PR
    (lecture de `products` + `merchants` approuvés, comme `/marketplace`).
  - `mcp_access_logs` n'existe pas non plus, mais `McpTab` gère déjà son
    absence proprement (message « pas encore configuré »). Laissé tel quel.
- **Authentification** : `signInWithPassword`, `signUp`, `signOut`,
  `getSession`, `onAuthStateChange`, `getClaims` (vérification du jeton côté
  serveur dans `src/integrations/supabase/auth-middleware.ts`).
- **Temps réel** : `NotificationsPanel.tsx` (canal Postgres).
- **Stockage de fichiers** : aucun appel `storage.from` dans `src/`.
- **Clé service** (`supabaseAdmin`) : 5 fichiers serveur — webhook paiements,
  Solana, Solana Pay, Twilio, client serveur.

## 4. Deux chemins possibles — décision de Matt requise (BLOCAGE B-01)

**Option A — Pile Supabase auto-hébergée sur Coolify** (Coolify propose ce
modèle de service) : PostgreSQL + GoTrue (auth) + PostgREST + Realtime, tous
sur votre serveur. Le code ne change presque pas (URL et clés seulement), les
exigences C-01 à C-05 sont fournies par la pile. Le moteur reste PostgreSQL
auto-hébergé ; aucune dépendance au service hébergé supabase.com.

**Option B — PostgreSQL seul + serveur applicatif** : remplacer le client
Supabase par des fonctions serveur qui se connectent à PostgreSQL et posent
elles-mêmes les claims (C-05), et brancher l'authentification sur le contrat
d'identité TAKATAK `cct`. Plus de travail (43 RPC, 43 tables, auth, temps
réel), mais une seule brique à exploiter.

Recommandation technique : **A pour le pilote** (risque minimal, code déjà
testé), **B à long terme** quand le contrat d'identité TAKATAK `cct` existera.
Décision prise le 2026-12-12 : **Option A pour le LIVE initial**. L'option B reste la trajectoire de simplification après disponibilité du contrat d'identité TAKATAK `cct`. Le déploiement et la migration réels restent soumis aux preuves B-02 (service cible identifié, sauvegarde restaurable testée) et aux secrets/identifiants déjà configurés ; aucun secret n'est inventé.

## 5. Exécuter le banc

```bash
# Base JETABLE seulement (le script refuse toute autre adresse
# que localhost/127.0.0.1/postgres et toute base non vide).
PGURL=postgresql://postgres:postgres@localhost:5432/cct_harness \
  scripts/postgres-selfhosted/apply-migrations.sh
```

Sortie attendue (extrait du 2026-12-05) :

```
== 38 migrations appliquées sans erreur.
T1 OK : app.guard_bypass ignoré, champs protégés intacts
T2 OK : phone_verified non modifiable par le client
T3 OK : nouvelle adresse non vérifiée
T4 OK : non-propriétaire refusé
T5 OK : adresse invalide refusée
T6 OK : admin reconnu par user_roles peut approuver
T7 OK : 21 contrôles EXECUTE conformes
T8 OK : aucune écriture directe anon/authenticated sur 7 tables financières
PASS: RPC and phone verification ACLs, client financial write denial, ...
PASS: CCT wallet journal, refund pairs, purchase references, merchant reserves
```

Preuve négative : sans la nouvelle migration `20261205230000`, T8 échoue
(écritures navigateur encore permises sur `merchant_balances`,
`payment_webhook_events` et suppression de `refunds`).

## 6. Ordre de bascule (aucune étape sans l'accord de Matt)

1. Matt choisit A ou B (B-01) et confirme le service PostgreSQL Coolify existant (B-02).
2. Sauvegarde de la base Supabase actuelle (`nndsraaxbmfqkcruxobl`, référence
   de `supabase/config.toml`) **et test de restauration** sur une base jetable.
3. Restaurer cette copie sur une base Coolify **de préproduction**, lancer
   `finance-release-preflight.sql` et `finance-ledger-reconciliation.sql` en
   lecture seule, réconcilier les écarts sans effacer de preuve d'audit.
4. Appliquer les 17 migrations en attente, dans l'ordre, sur la préproduction ;
   relancer `role-tests.sql` adapté aux données réelles.
5. Seulement ensuite : production, après les portes PSP / légales / MFA
   (inchangées, voir `docs/TASK_QUEUE.md`).

— Taktak
