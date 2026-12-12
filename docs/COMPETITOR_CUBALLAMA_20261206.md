# Canada Coin Token — revue d'un concurrent : Cuballama

Date de vérification : **6 décembre 2026**. Analyse fondée sur les
fonctions publiquement décrites, non sur un compte Cuballama privé.

Concurrent retenu : [Cuballama](https://www.cuballama.com/es-CA), une
plateforme commerciale reliant des clients à des services et des achats
à destination de Cuba. Ce n'est **pas** un autre jeton CCT/CCPT ni un
fournisseur PSP partenaire. Il s'agit d'un concurrent **sur le parcours
client Cuba**, et non d'un comparable légal pour l'émission de tokens.

## Fonctionnalités vérifiées côté Cuballama

- Historique de compte et des mouvements, avec **filtrage par date ou
  par concept**. Source :
  https://www.cuballama.com/informacion/preguntas-frecuentes
  (section « ¿Cómo puedo revisar mi historial de compras? »).
- Affichage du statut de réception d'une recharge et suivi dans
  l'historique (« Exitosa »). Source : même FAQ (« ¿Cómo sé que la
  recarga llegó al celular de mi familiar en Cuba? »).
- Marché de biens essentiels livrés à la famille à Cuba et app
  mobile ; source : https://play.google.com/store/apps/details?id=com.touwolf.cllappmovil
  et https://www.cuballama.com/es-CA.
- Informations client sur l'assistance et la consultation des mouvements ;
  source : FAQ ci-dessus.

Ces services impliquent des opérateurs et accords réels. Ne pas copier
des promotions, recharges, remises de fonds ou engagements de livraison
sans contrats, disponibilité et autorisations financières vérifiés.

## État CCT vérifié dans GitHub (main 7d5a9b1)

CCT propose déjà un récapitulatif par catégorie, une recherche texte et
des reçus sur `/activity`. Mais aucun sélecteur de dates ne figurait
dans `src/routes/activity.tsx`, et le collecteur
`src/lib/activity.ts` renvoyait au plus 50 lignes de chaque famille
sans paramètre temporel. Le libellé du jeton de toute commande était
codé en dur à `CCPT` même si les commerçants canadiens acceptent CCT.

## Amélioration développée — PR séparée pour ne pas écraser PR #1

- Filtre **Du / Au** sur `/activity` (date locale, dernier jour
  inclus), appliqué directement aux requêtes PostgreSQL/RLS des cinq
  catégories, combiné à la recherche et aux catégories existantes.
- États visibles : erreurs de chargement explicites (pas de faux
  « historique vide »), fourchette invalide et remise à zéro des filtres.
- Affichage transparent de la limite actuelle (50 enregistrements
  récents par famille et période). **Une pagination exhaustive est
  encore à réaliser** avant de prétendre à des exports fiscaux complets.
- Libellé CCT/CCPT des commandes dérivé de la juridiction du marchand
  approuvé (Canada/Cuba), au lieu de `CCPT` forcé partout.

Aucune recharge mobile, commande fournisseur, versement, achat ou
intégration nouvelle n'est activée. Le travail améliore la lisibilité
de l'historique existant, il ne prouve ni migration sur Coolify, ni
paiements LIVE, ni parité fonctionnelle globale avec Cuballama.

## Différences et futurs points de décision

| Aspect | Cuballama (source publique) | CCT dans GitHub | Statut |
| --- | --- | --- | --- |
| Recherche par date / catégorie | Oui, FAQ | Catégorie existante, dates ajoutées dans une PR | Code soumis à CI, non LIVE |
| Suivi client | Statut recharge consultable | Statut transaction et reçus | Pas d'attestation de livraison bancaire |
| Marché de biens Cuba | Oui | Catalogue de marchands approuvés | Pas de chaîne logistique live attestée |
| Recharges téléphoniques | Oui | Sans intégration opérateur autorisée | Hors périmètre de cette livraison |
| Assistance et livraison | Offres décrites | Conditions de réalisation dans PR #1 d'un autre agent | Sans prestataire de livraison attesté |
| Intégration PSP / transferts | Service existant selon site | Fournisseur natif et conformité manquants | **Bloquant**, ne pas simuler |

**Critère de finalisation** : les évolutions de code ne sont pas LIVE
tant qu'une version déployée n'est pas reliée au commit et aux services
réels PostgreSQL/Coolify, auth TAKATAK, PSP et contrôles réglementaires.
