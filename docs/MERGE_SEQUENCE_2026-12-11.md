# Séquence de fusion des PR #3 → #4 → #6 (+ #5) — répétée et vérifiée

_Signé Taktak, 2026-12-11 ≈ 18 h 30 HNE. Préparation seulement : **aucune fusion
n'a été faite**. Fusion réservée à Matt (ou à l'agent sur son « oui » explicite
pour chaque PR)._

## Résultat de la répétition

Branche `taktak/merge-rehearsal-3-4-6` = `main` `41629c7` + fusion « squash » de
#3, puis #4, puis #6, exactement comme le bouton GitHub « Squash and merge ».

| Preuve | Résultat |
| --- | --- |
| CI GitHub (déclenchement manuel, run **#306**, id `48894456466`, tête `24a8243`) | build **SUCCESS**, banc PostgreSQL **SUCCESS**, déploiement **SKIPPED** (verrou `false &&`) |
| Banc local PostgreSQL 16, avec publication `supabase_realtime` | **41 migrations**, T1–T11 OK, preflight et réconciliation PASS |
| Banc local, sans publication (cible PostgreSQL seul) | 41 migrations, T1–T11 OK |
| Tests de source `node --test tests/*.test.mjs` | 37/37 |

## Étapes, dans cet ordre

1. **PR #3** (page d'attente) — fusion directe, aucun conflit avec `main`.
2. **PR #4** (suivi de livraison) — conflits **uniquement** dans 6 fichiers de
   suivi : `WORKLOG.md`, `docs/AGENT_HANDOFF.md`, `docs/DECISIONS.md`,
   `docs/DEPLOYMENT.md`, `docs/PROJECT_STATUS.md`, `docs/TASK_QUEUE.md`.
   Résolution : **garder les deux blocs** (sections ajoutées en tête par chaque
   PR ; aucune ligne à supprimer). Aucun conflit de code.
3. **PR #6** (notifications temps réel) — conflits dans `WORKLOG.md`,
   `docs/AGENT_HANDOFF.md` (garder les deux) et **deux fichiers de tests** :
   - `scripts/postgres-selfhosted/role-tests.sql` : Git entremêle T10 et T11
     autour de lignes communes ; **ne pas** résoudre en concaténant les
     marqueurs. Résolution correcte : partir de la version issue de #4 (T10
     complet), puis insérer **tel quel** le bloc T11 de #6 (de
     `-- ---------- T11` jusqu'à `ROLLBACK TO SAVEPOINT t11;`) juste avant le
     `ROLLBACK;` final. Il doit rester **un seul** `ROLLBACK;` en fin de fichier.
   - `tests/security-contracts.test.mjs` : garder le test de #4 (« order
     fulfillment timeline… ») puis ajouter le test de #6 (« notifications reach
     users live… »). Vérifier avec `node --check`.
4. Après chaque fusion : attendre la CI de `main` (build + banc) avant la suivante.

La branche de répétition contient le résultat exact attendu : on peut comparer
`git diff taktak/merge-rehearsal-3-4-6 main` après la 3ᵉ fusion — l'écart doit
être vide (hors lignes de WORKLOG/relève éventuellement ajoutées entre-temps).

## PR #5 (devis de transaction — autre agent, brouillon)

- État au 2026-12-11 : brouillon, tête `1d46f83`, CI **SUCCESS** (build + banc),
  `clean` contre `main`. Non touchée par Taktak.
- Testée **par-dessus** la séquence #3/#4/#6 (localement, non poussé) :
  **42 migrations OK**, T1–T11 OK, ses tests « QF OK » (conversion + CA + CU) et
  « QC OK » (double exécution concurrente sérialisée) passent.
- Conflits attendus : `WORKLOG.md`, `docs/AGENT_HANDOFF.md` (garder les deux) et
  `tests/security-contracts.test.mjs`. **Attention** : #5 **renomme et remplace**
  deux tests de `main` — « transaction UI refuses unverified step-up and routes
  Canadian payments to CCT » et « unquoted conversion and CA/CU merchant reviews
  remain closed ». Lors de sa fusion, **retirer** ces deux anciennes versions et
  garder celles de #5, sinon 2 tests échouent (vérifié : 41/41 avec la bonne
  résolution, 2 échecs sinon).
- Ordre conseillé : #5 après #6, sur décision de Matt et de son agent.

## Ce qui reste hors de portée de la fusion

Fusionner ne met **rien** en ligne : migrations non appliquées (B-01/B-02),
`canadatoken.ca` toujours servi par l'application Coolify `static-sites`
(B-03), déploiement verrouillé dans la CI.

— Taktak
