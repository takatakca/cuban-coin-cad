# Mise à jour prioritaire — 2026-12-12, tranche 16 h EST

Cette mise à jour **supersède les états obsolètes** plus bas qui parlent encore d'un choix produit ouvert, d'absence de filtrage sanctions ou d'une approbation Matt par fusion.

1. **Produit tranché** : le canon est désormais **CCT + CCPT en circuit fermé**; CUBA SPL est historique et ne doit déclencher ni mint, mainnet, liquidité, cotation, cash-out ou conversion implicite.
2. **Sanctions source** : le filtrage a été implémenté et fusionné (`20261212010000_sanctions_screening.sql`, T12, `docs/SANCTIONS_SCREENING.md`). Il reste volontairement **désactivé/fail-closed** tant qu'aucune liste officielle choisie et aucun avis juridique écrit sur l'Arrêté de 1992/listes étrangères ne sont disponibles.
3. **Identité TAKATAK `cct`** : revalidée le 2026-12-12 contre `takatak-v1` courant. `MASTER_API_SCOPES = ["1lv","on2go","foodhub"]`; `cct` est absent. Aucune autorisation/secret client `cct` n'a été retrouvé dans Drive.
4. **MFA transactionnelle** : le code actuel refuse `step_up`, `manual_review` et `block` lors de l'exécution. Une vérification de téléphone générale existe mais **n'est pas une MFA liée au devis**. Le facteur maître ne doit pas être inventé avant l'autorité d'identité `cct`.
5. **PSP** : l'endpoint CCT vérifie seulement une signature canonique HMAC CCT après normalisation. Aucun adaptateur de signature native ni contrat PSP réel n'a été retrouvé; l'auto-crédit reste interdit.
6. **Preuves réglementaires** : la recherche Drive de cette tranche n'a retrouvé **aucune** preuve signée d'inscription/qualification FINTRAC, Banque du Canada, avis Canada–Cuba/sanctions, contrat PSP ou choix de liste officielle. Les dossiers ci-dessous restent des dossiers de préparation, pas des approbations.

**Conséquence release** : ne pas activer paiements réels, dépôts auto-crédités, règlements, sanctions obligatoires ou opérations mainnet tant que ces preuves externes et le runtime LIVE ne sont pas vérifiés.

---
# Dossiers de conformité en préparation — FINTRAC, sanctions, 2FA, identité TAKATAK

_Signé Taktak, 2026-12-11. **EN PRÉPARATION — rien n'a été déposé, signé, envoyé
ni activé.** Ces dossiers rassemblent, pour Matt et pour le conseil juridique, ce
que le code fait réellement aujourd'hui (vérifié dans le dépôt), ce que les
autorités publient (sources officielles citées), et ce qui manque. Ce ne sont
pas des avis juridiques : chaque qualification (MSB ou non, PSP ou non,
« monnaie virtuelle » ou non) reste à trancher par un avocat qualifié._

---

## 1. FINTRAC / LRPCFAT

### Question préalable pour le conseil
Le modèle actuel (ADR-002) est un **crédit en circuit fermé** (CCT au Canada,
CCPT à Cuba), sans mint public, sans échange et sans retrait libre. Le jeton
« CUBA » des notes Drive (SPL Solana, 9 décimales, 1 G) serait, lui, plus
proche d'une monnaie virtuelle. **La qualification dépend du choix produit
encore ouvert (CUBA vs CCT/CCPT).**

### Ce que FINTRAC publie (à confirmer par le conseil)
- L'exploitation d'une entreprise de services monétaires (ESM/MSB), notamment
  pour le « commerce de monnaie virtuelle », exige l'**inscription auprès de
  FINTRAC avant de commencer** — https://fintrac-canafe.canada.ca/guidance-directives/guidance-directives-eng
- Déclaration d'opération importante en monnaie virtuelle (**LVCTR**) dès
  l'équivalent de **10 000 $** reçu, **règle des 24 heures** incluse —
  https://fintrac-canafe.canada.ca/guidance-directives/transaction-operation/lvctr/lvctr-eng
- Conservation des déclarations et registres **au moins cinq ans** —
  https://fintrac-canafe.canada.ca/guidance-directives/recordkeeping-document/record/msb-eng
- Règle du déplacement (« travel rule ») pour virements électroniques et
  transferts de monnaie virtuelle — même page d'obligations ci-dessus.

### Ce que le code fait déjà (vérifié)
- Dossiers KYC : `kyc_cases` (statuts `not_started`→`approved`/`rejected`,
  niveaux `basic`/`enhanced`), `kyc_documents`, limites `user_limits`.
- Signalements : `compliance_flags`, `fraud_events` (gravité), décision de
  risque serveur `allow / step_up / manual_review / block`.
- Exports CSV admin (`ReportsTab`) : dépôts, transactions, commandes,
  remboursements, litiges, règlements, KYC, signalements, fraude, journal
  d'audit — chaque export journalisé (`log_report_export`).
- Pages publiques : conditions, confidentialité, divulgation des risques,
  usage acceptable, contrat commerçant, conformité, frais.

### Manques (à combler seulement après l'avis)
- Aucun calcul automatique de seuil 10 000 $ ni d'agrégation 24 h.
- Aucun module de déclaration (LVCTR / déclaration d'opération douteuse) ni
  de règle du déplacement.
- Pas de politique de conservation ≥ 5 ans prouvée sur la base cible.
- Pas de programme de conformité écrit (agent de conformité, évaluation des
  risques, formation, examen bisannuel).

### À fournir par Matt / le conseil
Avis de qualification (MSB ou non) pour le modèle retenu ; si MSB : numéro
d'inscription FINTRAC, agent de conformité désigné, politique écrite.

---

## 2. Sanctions et Cuba

### Points publiés (à confirmer par le conseil)
- Canada : l'**Arrêté de 1992 sur les mesures extraterritoriales étrangères
  (États-Unis)** interdit aux personnes morales canadiennes de se conformer à
  une mesure extraterritoriale américaine nuisant au commerce Canada–Cuba, et
  impose d'**aviser le procureur général du Canada** de toute directive ou
  communication s'y rapportant — https://laws-lois.justice.gc.ca/eng/regulations/SOR-92-584/FullText.html
- États-Unis : un **décret du 1er mai 2026 (EO 14404)** élargit les sanctions
  secondaires visant Cuba (source secondaire : Baker McKenzie Sanctions News).
  Risque concret si un fournisseur américain (paiement, nuage, magasin
  d'applications) est dans la chaîne.
- Risque observé chez un concurrent : une plateforme Cuba-diaspora a fermé en
  2026 après des sanctions visant des entités liées à GAESA
  (`docs/COMPETITOR_GAP_ANALYSIS.md`, section Katapulk).

### Ce que le code fait déjà
Contrôle KYC et décision de risque serveur ; **aucun** filtrage de listes de
sanctions (ni personnes, ni commerçants, ni entités liées à l'État cubain).

### Manques
- Fournisseur de filtrage contracté (listes canadiennes ; listes américaines
  seulement si l'avis le juge pertinent compte tenu de l'Arrêté de 1992).
- Filtrage des **commerçants cubains** (propriété, liens GAESA/État) avant
  approbation, et refiltrage périodique.
- Procédure d'avis au procureur général si une directive américaine arrive.

### À fournir
Avis juridique Canada–Cuba (y compris l'Arrêté de 1992 et le risque
fournisseurs américains) ; choix et contrat du fournisseur de filtrage.

---

## 3. Paiement : Bank of Canada (LAPDR) et fournisseur PSP

- La **Loi sur les activités de paiement de détail** exige l'**inscription
  auprès de la Banque du Canada avant** d'exercer des activités de paiement de
  détail ; obligatoire depuis le **8 septembre 2025** —
  https://www.bankofcanada.ca/core-functions/retail-payments-supervision/supervisory-framework/
- Selon le montage retenu (PSP tiers qui détient les fonds, ou CCT qui les
  détient), CCT peut être ou non un PSP au sens de la loi : à trancher.
- Code : aucun crédit de dépôt sans signature fournisseur vérifiée (verrou
  existant) ; adaptateur PSP natif absent.

---

## 4. Double authentification à chaque transaction (ADR-008)

### Ce que le code fait déjà (vérifié)
- Le serveur peut décider `step_up` ; **toute** décision `step_up`,
  `manual_review` ou `block` échoue fermée (migration
  `20261014183000_harden_marketplace_checkout.sql`, lignes 96–97).
- `TransactionReview.tsx` : aucune case à cocher ne remplace une vraie
  vérification (ligne 46).
- Vérification du téléphone par fonction serveur seulement
  (`mark_phone_verified`, test T2).

### Conception proposée (à valider, non codée)
1. Défi lié à la transaction : `step_up_challenges(id, user_id, quote_id,
   montant, devise, expire_at, consommé_at)` — un défi par devis (PR #5),
   usage unique, 5 minutes.
2. Facteur : TOTP (application d'authentification) en priorité ; courriel en
   secours. **Pas de SMS** sans nouvel ordre explicite (décision TAKATAK
   existante).
3. La RPC d'exécution exige un défi `consommé` lié au **même** devis et au
   **même** montant ; sinon refus.
4. Tests : rejeu, défi d'un autre utilisateur, montant modifié, expiration,
   exécution concurrente.

### Dépendances
Identité TAKATAK `cct` (section 5) pour savoir **quel** facteur est maître ;
PR #5 (devis) pour lier le défi.

---

## 5. Identité TAKATAK — client `cct` (ADR-007)

### Règle existante
TAKATAK est l'autorité d'identité ; **ne pas** inventer d'identités croisées
ni se connecter directement à la base maître tant que le client `cct` n'est
pas autorisé par la gouvernance de l'API maître.

### État vérifié
- L'application utilise encore Supabase Auth (7 méthodes recensées par la
  PR #5 : connexion, inscription, déconnexion, session, écoute, `getClaims`…).
- Registre Drive « Supabase Exit » : le projet Auth V1 `pcjfahhlozsseqqevimi`
  ne doit **jamais** être fermé avant migration de toutes ses dépendances.

### À demander à la gouvernance TAKATAK (par Matt)
1. Création du client `cct` (identifiant, URI de retour, portées).
2. Revendications fournies : identifiant stable, courriel vérifié, niveau KYC
   (si TAKATAK le porte), facteurs MFA enrôlés.
3. Mode : OIDC standard vers l'application CCT ; CCT garde ses propres données.
4. Plan de rattachement des comptes CCT existants (par courriel vérifié,
   avec consentement), sans fusion silencieuse.

---

## Ordre recommandé

1. Choix produit CUBA vs CCT/CCPT → 2. avis juridique (FINTRAC, LAPDR,
sanctions/Arrêté 1992) → 3. PSP + fournisseur de filtrage → 4. client
TAKATAK `cct` → 5. code : seuils/déclarations, filtrage, défi MFA lié au devis
→ 6. tests sur le banc PostgreSQL → 7. accord de Matt par version.

— Taktak
