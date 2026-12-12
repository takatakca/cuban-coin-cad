# Relève CCT — 6 décembre 2026 — PR #2

**Dépôt :** `takatakca/cuban-coin-cad`. **Branche indépendante :**
`taktak/activity-history-filters-20261206`, PR #2 brouillon,
issue de `main` au SHA `7d5a9b18bbc3bdd4c9abbe6b8a0d2b2c1baaefb0`.
La PR #1 PostgreSQL/Coolify et fulfillment reste active chez un autre
agent : ne pas effacer ni dupliquer ses modifications.

## Réalisé en code
- `src/lib/activity.ts` : filtre « Du/Au » réel sur cinq familles
  de transactions via `created_at` et filtres propriétaires RLS.
  Dates locales, dernier jour inclus, erreurs de base remontées.
- Les commandes affichent CCT pour les marchands CA et CCPT pour CU,
  au lieu d'un CCPT erroné pour toute commande.
- Les reçus historiques se chargent par UUID exact avec contrôle
  du propriétaire, même au-delà des 50 derniers éléments.
- `src/routes/activity.tsx` : date-range, remise à zéro, recherche,
  catégories et messages d'erreur véridiques. Limite explicite
  de 50 éléments les plus récents par famille dans une période.
- `src/routes/activity.$transactionId.tsx` : erreur réseau distincte
  d'un enregistrement inexistant, avec bouton de nouvelle tentative.
- `tests/security-contracts.test.mjs` et workflow
  `cct-activity-readiness.yml` : vérifications de code/build,
  **aucune étape de déploiement** et concurrence CI dédupliquée.
- `docs/COMPETITOR_CUBALLAMA_20261206.md` : analyse d'un seul
  concurrent d'achats/services Cuba, preuve officielle
  https://www.cuballama.com/informacion/preguntas-frecuentes.

## Sources relues
GitHub AGENTS.md, WORKLOG.md, documents canoniques et PR #1.
Drive : `NOTE-NUIT-2026-12-05.md`, `2026-12-06.md`,
instructions CCT 2025 et inventaire de novembre.
Les anciennes directives sur le mint/trading ne prouvent ni
la conformité actuelle ni l'existence d'une infrastructure LIVE.

## Blocages et prochaine action exacte
B-01 : Matt décide A ou B pour la pile PostgreSQL Coolify.
B-02 : service PostgreSQL existant, accès, sauvegarde restaurée,
contrat TAKATAK cct et JWT/RLS.
B-03 : contrat PSP, preuve native des paiements, FINTRAC/sanctions,
MFA transactionnelle, réconciliation du grand livre.
B-04 : origine, TLS, /api/health et SHA LIVE non vérifiés.
B-05 : aucune fusion/déploiement/achat/envoi externe sans autorisation
individuelle de Matt. PR #1 et PR #2 restent en brouillon.

**Reprise :** vérifier le dernier SHA de PR #2, le build CI exact,
corriger toute erreur réelle, laisser le blocage LIVE inscrit.
Les résultats de CI et PostgreSQL jetable ne signifient pas « projet
complété à 100 % » sur la production.
