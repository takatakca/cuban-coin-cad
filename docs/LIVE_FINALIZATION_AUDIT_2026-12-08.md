# Cuban Coin CAD — audit de reprise LIVE
Date : 2026-12-08 (EST)
Dépôt : https://github.com/takatakca/cuban-coin-cad
Branche : main
HEAD observé : 60512a78fe3a3ffe25fca03ef50210ac97389a1a

## Vérifications réellement effectuées

- Dépôt privé accessible et permissions GitHub de lecture/écriture/admin confirmées.
- Commit HEAD observé : 60512a78fe3a3ffe25fca03ef50210ac97389a1a.
- GitHub Actions pour ce SHA, événement push : run #265, terminé avec conclusion success.
- Les notes canoniques GitHub ont été relues : WORKLOG.md, docs/AGENT_HANDOFF.md, docs/TASK_QUEUE.md, docs/PROJECT_STATUS.md, docs/DEPLOYMENT.md, docs/DECISIONS.md, docs/COMPETITOR_GAP_ANALYSIS.md, docs/ENVIRONMENT_SETUP.md, docs/PRODUCTION_READINESS.md, docs/BACKUP_RECOVERY.md et docs/POSTGRES_COOLIFY_MIGRATION.md.
- La spécification historique Drive « 1. CubaCoin Token Specifications (SPL Token).txt » a ensuite été lue : CUBA, SPL Solana, 9 décimales, offre initiale 1 000 000 000, autorité CCC Admin Wallet.
- La documentation GitHub actuelle décrit CCT + CCPT comme crédits fermés utilisables chez des commerçants approuvés. Cette différence de produit est une décision propriétaire non résolue. Aucun mint, mainnet, pool de liquidité, échange ou conversion de solde ne doit être lancé sans décision écrite de Matt et validation juridique.
- Analyse concurrentielle TropiPay présente dans docs/COMPETITOR_GAP_ANALYSIS.md. La transparence des conditions de livraison commerçant est intégrée à main; elle n'est pas prouvée en production.

## Contrôles LIVE — résultat du 2026-12-08

| Contrôle | Résultat |
| --- | --- |
| PostgreSQL de production Coolify (service, DB, rôles, schéma) | NON VÉRIFIÉ : aucun accès/action Coolify ou accès DB de production disponible dans cette session |
| Sauvegarde PostgreSQL restaurable | NON VÉRIFIÉE : aucune sauvegarde ni restauration réelle observée |
| Migrations sur base de production | NON VÉRIFIÉES et non exécutées |
| CI PostgreSQL 16 jetable | PASS en CI, mais ne constitue pas une preuve de production |
| Domaine canadatoken.ca et /api/health | Non vérifiables par l'outil de consultation Web disponible (URL inaccessible via ce canal); aucun SHA servi en production confirmé |
| SMTP / retrait de Resend | NON VÉRIFIÉ en runtime. Recherche du code : aucun résultat pour RESEND_API_KEY, SMTP_HOST ou nodemailer; le seul résultat « Resend » est le libellé UI « Resend code » pour renvoyer un code OTP. Aucun SMTP opérationnel n'a été prouvé. |
| Authentification transactionnelle MFA | NON IMPLÉMENTÉE/VALIDÉE comme step-up lié à une transaction; les notes et le composant TransactionReview indiquent explicitement qu'aucun step-up vérifié n'existe. |
| Identité TAKATAK source/client `cct` | NON AUTORISÉE / NON VÉRIFIÉE : contrat source et entitlements manquants |
| Contrat PSP et signature native | NON VÉRIFIÉS |
| FINTRAC/MSB, sanctions Canada/Cuba, BCC et avis juridique | NON VÉRIFIÉS |
| Paiements, dépôts, remboursements, règlements réels, mainnet/public trading | À MAINTENIR DÉSACTIVÉS |

## Limites d'accès rencontrées

Le catalogue des outils disponibles dans cette session ne fournit pas d'action Coolify, SSH, cPanel ou d'accès direct au PostgreSQL auto-hébergé. Le connecteur navigateur nécessite son contexte d'origine et n'a pas pu ouvrir une session de lecture. L'ouverture de canadatoken.ca et de /api/health par l'outil Web a retourné « URL not accessible via this tool ». Ces échecs d'accès ne prouvent pas que le site est hors ligne; ils signifient que son état LIVE n'a pas pu être confirmé.

## Décisions / accès requis avant poursuite

1. Matt confirme B-01 : A (pile Supabase auto-hébergée sur Coolify) ou B (PostgreSQL seul + serveur applicatif).
2. Matt fournit/autorise l'accès au service PostgreSQL Coolify EXISTANT et une sauvegarde restaurable; aucune nouvelle ressource payante ni migration sur une DB présumée.
3. Matt tranche la spécification canonique : CCT+CCPT ou CUBA (1B, 9 décimales). Ne pas fusionner les contrats.
4. Fournir le contrat PSP approuvé et l'adaptateur vérifiant la signature native; autorisations FINTRAC/sanctions/BCC/conseil juridique.
5. Autoriser le contrat d'identité TAKATAK source `cct` et son entitlement; implémenter une MFA transactionnelle serveur liée au paiement.
6. Fournir un accès au runtime LIVE et à son environnement SMTP pour vérifier le transport réel, les secrets présents sans les exposer, et l'envoi/réception de messages de contrôle autorisés.
7. Après ces portes : backup/restore vérifié, migration en environnement restauré, preflight financier et réconciliation lecture seule, tests RLS/RPC adversariaux, puis autorisation distincte de déploiement par SHA et cible.

## Conclusion

Le code et la CI sont vérifiés au SHA indiqué. La finalisation LIVE à 100 % n'est PAS atteinte. Aucun déploiement, accès/mutation DB de production, migration réelle, paiement, achat, rotation de secret ou courriel externe n'a été effectué. Ne pas envoyer « TERMINÉ — cuban-coin-cad » avant clôture vérifiée de toutes les portes ci-dessus.

— Taktak / GPT-6.2, audit de reprise du 2026-12-08
