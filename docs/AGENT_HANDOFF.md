# FINAL — 2026-12-13 01:01 EST — B-02/B-03 access recheck

**Verdict: no newly authenticated Coolify/PostgreSQL CCT access is available in this session. B-02 and B-03 remain hard-blocked. No production operation was attempted.**

## Fresh primary evidence
- GitHub main before this notes-only update: `c7c9c9541bffbc7db135a73b325f7f7b349f457f`.
- Drive hosting MAIN FILE (latest revision read: `AIABs59Jp6PdjlPNXuK6bbEpkOzLU6LhnR3D7-IS4fEB3YfBKAaEq0q3nLv_4767QMuAIDwHP_gD3sddC8VWWnWn7mL1vnUC-d0fTK8otqU`, modified 2026-12-11) still lists **O-19 OWNER / TO DO**. It says the old Coolify API token was rotated and no longer works; agent steps require a new short-lived token or owner UI action.
- Current connected tool inventory exposes no Coolify, SSH or PostgreSQL host-management action. Browser `list_tabs` fails: `Browser access requires the originating browser context`.
- Fresh Supabase inventory lists exactly five projects: FESTI ICE (`anyiaszbjsyrxfgjbwdt`), takatak-foodhub (`uwowuktwcsxbvnfjjpwh`), TAKATAK STAGING (`utuvzrqvivqyziibobvu`), TAKATAK User Official Dashboard V1 (`pcjfahhlozsseqqevimi`), ALKAO (`ysghtkallwuoodwqgkjm`). CCT project `nndsraaxbmfqkcruxobl` is absent. Do not substitute an unrelated project.
- GitHub search for `CCT_DATABASE_URL` finds only documentation and SQL invocation examples; no actual runtime URL is stored in tracked source. No secret was read or inferred.
- `deploy/holding-page/README.md` still marks the page **READY / NOT PUBLISHED**. The Coolify `static-sites` app `g3v2a2r0xohtcpsdnmkjk4ip` is shared; no domain-isolated authenticated write path is available. No blind overwrite.
- Public check: the available root-page result is a cached snapshot crawled five months ago, not a fresh HTTP observation. `/api/health` and DNS-over-HTTPS endpoints are inaccessible through the available web path. Current public HTTP status, DNS answer, health and deployed SHA are therefore **unverified**, not asserted.

## Consequence
- B-02: no actual backup, restore test, production migrations, PostgreSQL preflight, ledger reconciliation or RLS/RPC checks could be run. No CCT database was touched.
- B-03: no holding-page publication or DNS change was made. The shared `static-sites` service was left untouched.
- No current LIVE SHA or 100% LIVE certification can be claimed.

## Remaining dependency chain
1. Restore an authenticated Coolify access path for vps2 (O-19) and an authorized CCT PostgreSQL connection/target.
2. Identify the exact CCT service/database, take a real backup, restore into a disposable database and verify the restore.
3. Apply migrations in order and run the full PostgreSQL acceptance harness, finance preflight and ledger reconciliation; then run authenticated/anonymous RLS and RPC tests.
4. Inspect the shared `static-sites` routing and publish the holding page only for `canadatoken.ca`, without changing other domains.
5. Prove fresh HTTPS response, `/api/health` and exact release SHA.
6. Only with real evidence: enable TAKATAK `cct` identity scope and transaction-bound MFA; implement provider-native PSP signature verification from an actual contract; obtain regulatory/legal evidence and official sanctions source before activation.

## Competitor analysis already completed
`docs/COMPETITOR_GAP_ANALYSIS.md` contains two direct public-feature reviews: Katapulk (2026-12-09) and TropiPay (2026-12-06). Katapulk's differentiators include private merchants, transparent per-store delivery fees, order-stage notifications, multi-store cart and phone/WhatsApp ordering. TropiPay's public marketplace includes food/grocery/tourism, gift cards and mobile top-ups, with provider-mediated recharge terms. CCT's merchant fulfillment profile and append-only order timeline are already in source; remaining gaps include multi-store settlement, phone/WhatsApp, provider-backed top-ups/gift cards and a native PSP adapter. These are source-level features only, not live-operation claims. No duplicate competitor analysis was needed.

**Safety:** no RESET, email, payment, OTP/code, signature or secret. No unrelated project, `inntime.ca` or Délices d'Aden touched.

— Taktak
# START — revalidation B-02/B-03 — 2026-12-13 01:01 EST

- GitHub source of truth at start: `main` = `bb12276d768a1d1e113891c790ca509ab0ae8b66`.
- Canonical CCT Drive journal reread; hosting MAIN FILE reread, latest revision `AIABs59Jp6PdjlPNXuK6bbEpkOzLU6LhnR3D7-IS4fEB3YfBKAaEq0q3nLv_4767QMuAIDwHP_gD3sddC8VWWnWn7mL1vnUC-d0fTK8otqU`, last modified 2026-12-11. O-19 remains OWNER / TO DO: old Coolify API token was rotated and no longer works; a new short-lived token or manual owner action is required.
- Current tool inventory has no Coolify, SSH or direct PostgreSQL host-management connector. Browser connector returns `Browser access requires the originating browser context`; no browser tab can be inspected.
- Supabase project inventory contains only FESTI ICE, takatak-foodhub, TAKATAK STAGING, TAKATAK User Official Dashboard V1, ALKAO. CCT project `nndsraaxbmfqkcruxobl` is absent. No unrelated database may be substituted.
- `CCT_DATABASE_URL` appears only in runbook and SQL invocation examples; no actual runtime value is available in repo. Never infer or expose secrets.
- B-03: `deploy/holding-page/README.md` still says the page is ready and not published. `static-sites` is a shared Coolify application; no isolated write path is exposed. Do not overwrite the shared service.
- Public verification: current web tooling returns only a root snapshot crawled five months ago; `/api/health` and DNS-over-HTTPS lookups are inaccessible through the available web path. This is not a fresh HTTP/SHA proof.
- Competitive review is already complete and in `docs/COMPETITOR_GAP_ANALYSIS.md`: Katapulk (2026-12-09) and TropiPay (2026-12-06), with documented feature gaps and boundaries. Do not duplicate.
- Continue to search for any newly connected, authenticated infrastructure access and fresh signed evidence only. No RESET, email, payment, OTP, signature or secret.

---
# ADDENDUM FINAL — GitHub Actions exécuteur indisponible — 2026-12-12

- Commit docs FINAL `525c87627427200f9ad7085ca2e4607e73d191fe`, run **#337**.
- Tentative 1 : `Verify off-server build` et `Apply all migrations on disposable PostgreSQL 16 + role tests` = **failure avant toute étape** (`steps=[]`). Les deux téléchargements de logs échouent `BlobNotFound`. Déploiement gated = skipped.
- Retry autonome des seuls jobs échoués effectué. Tentative 2 : mêmes deux jobs, nouveaux IDs, **même failure avant toute étape**, `steps=[]`, logs encore `BlobNotFound`. Ce retry n'est pas un RESET.
- Diff `0ff3d3c… → 525c876…` : uniquement quatre fichiers de notes (`WORKLOG.md`, `docs/AGENT_HANDOFF.md`, `docs/PROJECT_STATUS.md`, `docs/TASK_QUEUE.md`); aucune source applicative, migration ou workflow modifiée.
- Dernier checkpoint réellement exécuté : `0ff3d3c7a8c0457d5e31aaf757589a7e68b7cda0`, Actions **#336 SUCCESS** : build SUCCESS + banc PostgreSQL 16 complet SUCCESS; deploy gated skipped.
- Conclusion : **hard blocker GitHub Actions runner/log allocation**, séparé des hard blockers LIVE déjà documentés. Aucun test n'a échoué sur #337 parce qu'aucun test n'a commencé.
- Ce commit d'addendum est volontairement notes-only avec marqueur `[skip ci]` pour ne pas créer une boucle artificielle pendant l'indisponibilité de l'exécuteur.

Tous les autres points de reprise restent ceux du FINAL précédent : accès Coolify/PG → backup/restore → migrations/banc → holding isolée → health/SHA → contrôles LIVE, puis identité `cct`/MFA/PSP/réglementaire sur preuves réelles.

---
# FINAL de tranche — 2026-12-12, successeur 16 h EST — Taktak / GPT-5.6 Sol

**Résultat : tout ce qui est autonome et prouvable dans cette session est poussé; le projet reste NON certifiable 100 % LIVE pour des blocages externes démontrés, pas pour une tâche GitHub ouverte.**

- `main` avant ce FINAL : `0ff3d3c7a8c0457d5e31aaf757589a7e68b7cda0`; Actions **#336 SUCCESS**.
- Jobs #336 : build off-server SUCCESS; toutes les migrations + tests rôles/finance sur PostgreSQL 16 jetable SUCCESS; déploiement pilote SKIPPED par garde; **0 PR ouverte**.
- B-02 : aucun accès/action Coolify/SSH/PostgreSQL CCT authentifié et aucun URL DB réel disponible. Le navigateur connecté a été retenté et échoue encore `Sheep MCP session closed: RPC INTERNAL`.
- B-03 : holding page prête en source; `static-sites` UUID `g3v2a2r0xohtcpsdnmkjk4ip` est partagé; aucun write path authentifié, donc aucun overwrite global.
- LIVE : `canadatoken.ca` et `/api/health` non accessibles depuis les canaux disponibles; DNS non résolu côté runner. Aucun SHA LIVE certifié.
- Supabase : aucun projet CCT dans le compte connecté; ne jamais réutiliser un projet voisin.
- TAKATAK : `cct` absent de `MASTER_API_SCOPES` courant (`1lv`, `on2go`, `foodhub`).
- MFA : le code bloque correctement `step_up/manual_review/block`; pas de facteur transactionnel lié au quote sans autorité `cct`.
- PSP : frontière HMAC canonique sécurisée présente, mais aucun adaptateur natif ni contrat de signature fournisseur réel.
- Réglementaire/sanctions : aucun justificatif signé retrouvé pour FINTRAC, Banque du Canada, avis Canada–Cuba/Arrêté 1992, liste officielle ou contrat PSP. Le filtrage sanctions source reste désactivé jusqu'aux preuves requises.
- B-01 et produit : **clos** = option A Supabase-compatible sur Coolify/PostgreSQL; **CCT+CCPT fermé**.
- Interdits respectés : zéro RESET, courriel, paiement, code/OTP, signature ou secret; aucun toucher à `inntime.ca` ou Délices d'Aden.

**Point de reprise exact** : dès qu'un accès Coolify/PostgreSQL authentifié est réellement exposé, exécuter backup réel → restauration jetable → migrations + banc → publication isolée de la holding page sur `canadatoken.ca` seulement → `/api/health` + SHA exact → contrôles RLS/RPC/ledger/sanctions sur LIVE. Ensuite seulement fermer les gates identité `cct`, PSP natif et conformité sur preuves externes réelles.

---
# Checkpoint prioritaire — 2026-12-12, tranche 16 h EST — Taktak / GPT-5.6 Sol

Ce bloc supersède les formulations plus anciennes qui demandaient encore un choix B-01, un choix CUBA/CCT ou une approbation de fusion par opération.

- **GitHub/source** : START de relève `1c0bd1b84b856fa1db6520517cc85cf425a26ed7`, Actions **#335 SUCCESS**. Avant cette relève, la consolidation fonctionnelle était `d6b15b168ffd7ef11d79942ee8dd00c4c09147f1`, Actions #334 SUCCESS.
- **B-01** : résolu = pile Supabase-compatible auto-hébergée sur Coolify/PostgreSQL (option A).
- **Produit canonique** : **CCT + CCPT fermé**. Le CUBA SPL historique ne déclenche aucun mint/mainnet/liquidité/cash-out.
- **B-02 — HARD BLOCKER d'accès** : aucun connecteur/action Coolify, SSH ou PostgreSQL CCT authentifié n'est exposé dans cette session; aucun `CCT_DATABASE_URL` réel n'existe dans le dépôt; le projet Supabase historique CCT n'est pas dans le compte connecté. Ne jamais substituer FoodHub/ALKAO/TAKATAK.
- **B-03 — HARD BLOCKER de publication** : `deploy/holding-page/` est fusionné, mais `static-sites` (`g3v2a2r0xohtcpsdnmkjk4ip`) est une application partagée et aucun chemin d'écriture authentifié n'est disponible. Ne pas écraser globalement le service.
- **LIVE public** : `canadatoken.ca` et `/api/health` ne sont pas accessibles depuis les canaux disponibles; DNS non résolu depuis le runner et fetch web indisponible. Aucun SHA LIVE ne peut être certifié.
- **Identité TAKATAK** : `takatak-v1` autorise actuellement uniquement `1lv`, `on2go`, `foodhub` dans `MASTER_API_SCOPES`; **`cct` absent**. C'est une dépendance inter-projet, pas une permission à inventer ici.
- **MFA transactionnelle** : sûre par défaut mais incomplète. Les décisions `step_up`, `manual_review` ou `block` échouent fermées; aucun checkbox ne les contourne. Le facteur transactionnel lié au devis dépend de l'autorité d'identité `cct`/facteur maître.
- **PSP** : la route CCT accepte un événement canonique HMAC serveur; elle n'implémente pas la signature native d'un PSP. Aucun contrat/adaptateur natif signé n'a été retrouvé.
- **Conformité externe** : aucun document Drive/GitHub ne prouve une inscription/qualification FINTRAC, une inscription/qualification Banque du Canada, un avis juridique sanctions/Arrêté de 1992, ni un contrat PSP. Le filtrage sanctions source existe et reste fail-closed/non activé sans source officielle + avis.
- **Interdits** : aucun RESET, courriel, paiement, OTP/code Matt, signature ou secret. Ne pas toucher `inntime.ca` ni Délices d'Aden.

**Prochaine action exacte dès restauration d'un accès Coolify/PostgreSQL autorisé** : backup réel → restauration dans une base jetable → migrations + banc d'acceptation → publication isolée de la holding page pour `canadatoken.ca` seulement → `/api/health` avec SHA exact → contrôles RLS/RPC/ledger/sanctions sur LIVE. Tant que l'accès n'existe pas, conserver les flux financiers désactivés/fail-closed.

---
## Relève finale autonome — 2026-12-12 (Taktak / GPT-5.6 Sol)

### Source consolidée en main
- #3 page d'attente conforme.
- #10 intègre la sécurité KYC/litiges de #9 (T13).
- #11 intègre #4 + #6 : suivi livraison T10 + notifications Realtime T11.
- #12 intègre #5 : quotes serveur single-use, tests fonctionnels/concurrence, préflight, exports audités, logs webhook PII-safe, inventaire B-01/B-02.
- #13 intègre #7 + #8 : dossiers conformité et sanctions T12, **désactivées par défaut**, aucune liste réelle chargée.
- #14 intègre l'ancienne #2 : historique Du/Au côté PostgreSQL, erreurs explicites, reçus exacts, CCT pour CA / CCPT pour CU.
- Les anciennes PR #2/#4/#5/#6/#7/#8/#9 sont fermées comme supersédées, pas fusionnées depuis leurs bases obsolètes.

### Décisions autonomes sous l'autorité permanente de Matt
- **B-01 résolu : option A** — PostgreSQL auto-hébergé sur Coolify avec la couche compatible Supabase nécessaire au contrat actuel (auth, PostgREST/RPC, RLS, Realtime).
- **Produit canonique : CCT+CCPT fermé**. La fiche CUBA historique ne déclenche aucun mint, mainnet, liquidité, cotation, cash-out ni conversion implicite.
- L'autorité Taktak couvre fusion/déploiement/migration/configuration. Paiement réel, code/OTP, signature et secret à saisir par Matt restent réservés.

### Blocages réels restants
- **B-02 accès/backup** : aucun connecteur/token Coolify et aucun identifiant PostgreSQL CCT utilisable dans cette session. Le compte Supabase connecté ne contient pas de projet CCT; aucun projet hébergé parallèle n'a été créé.
- **B-03 publication holding page** : Coolify `static-sites` UUID `g3v2a2r0xohtcpsdnmkjk4ip` est identifié et partagé avec d'autres domaines. La source conforme est fusionnée, mais sans accès Coolify authentifié il serait dangereux d'écraser le service partagé à l'aveugle.
- **Preuve LIVE** : `canadatoken.ca` et `/api/health` ne se résolvent pas depuis les chemins réseau disponibles; ne pas revendiquer un SHA servi.
- **Preuves externes** : PSP natif/signature, inscriptions/avis réglementaires, liste de sanctions officielle et identité TAKATAK `cct` ne peuvent pas être fabriqués. Les flux financiers restent fail-closed.

Aucun courriel, paiement, achat, reset, logout, secret saisi ou signature. Prochaine action dès restauration d'un accès Coolify déjà autorisé : sauvegarde/restauration B-02, appliquer les migrations sur la vraie cible option A, publier la holding page par routage isolé de `canadatoken.ca`, puis vérifier `/api/health` et le SHA exact. — Taktak

## Intégration historique PR #2 — 2026-12-12 (Taktak)

L'amélioration d'historique de la PR #2 a été reconstruite sur le main consolidé plutôt que fusionnée depuis sa base obsolète : filtres Du/Au appliqués aux requêtes PostgreSQL, borne de fin inclusive via jour suivant exclusif, états d'erreur explicites, reçus exacts hors limite des 50, et libellé commande CCT pour CA / CCPT pour CU. Aucun paiement, migration ou déploiement ajouté par ce lot. La CI de la PR d'intégration fait foi.

## Relève — 2026-12-11 19 h 40 HNE (Taktak, Claude Opus 5.5)

- PR #8 : premier run CI (`a2993a4`) en échec sur T12 — égalité de `created_at` dans une transaction départagée au hasard ; corrigé par une colonne `seq` (`ff60d8f`, CI SUCCESS, T12 6/6 local).
- **Filtrage des sanctions préparé** (branche `taktak/sanctions-screening-20261211`) : migration non appliquée `20261212010000_sanctions_screening.sql`, conception `docs/SANCTIONS_SCREENING.md`, T12 + preuves négatives. Aucune liste réelle chargée, aucun fournisseur contacté.
- **Faille trouvée pendant ce travail (non corrigée ici, PR séparée à suivre)** : `guard_kyc_admin_fields` et `guard_dispute_admin_fields` sont `SECURITY DEFINER` et testent `current_user IN ('authenticated','anon')` — dans une fonction définisseur, `current_user` vaut le propriétaire, donc ces gardes ne se déclenchent jamais. Prouvé sur le banc : un client modifie son propre dossier KYC (`level`, `risk_level`, `risk_score`, `reviewed_by`, `reviewed_at`) tant qu'il est `not_started`/`rejected`.
- Aucun courriel, fusion, déploiement, Coolify/DNS/base, secret, paiement ni signature.

## Relève — 2026-12-11 18 h 45 HNE (Taktak, Claude Opus 5.5)

- État relu : `main` `41629c7` inchangé ; PR #3 `3cefe69`, #4 `453b65f`, #6 `251f7c9` vertes et `clean` ; #5 (autre agent) brouillon `1d46f83` CI SUCCESS ; #2 brouillon `dirty`.
- **Fusion répétée** sans rien fusionner : branche `taktak/merge-rehearsal-3-4-6` (squash #3→#4→#6 sur `main`), CI manuelle run #306 (`48894456466`) SUCCESS ; procédure exacte et pièges de conflit dans `docs/MERGE_SEQUENCE_2026-12-11.md`. #5 testée par-dessus en local : 42 migrations, QF/QC OK ; deux anciens tests de `main` renommés par #5 à retirer lors de sa fusion.
- **Dossiers de conformité en préparation** : `docs/COMPLIANCE_PACKETS_2026-12-11.md` (FINTRAC, sanctions/Arrêté de 1992, LAPDR Banque du Canada, 2FA liée au devis, client TAKATAK `cct`). Rien déposé, signé ni envoyé.
- Compétences demandées (`coordination_taktak`, `github_taktak`, `verification_deploiement`, `suivi_sessions_dev`) : absentes de cette session ; règles du dépôt suivies.
- Aucun courriel, fusion, déploiement, Coolify/DNS/base, secret, paiement ni signature.

## Supervisor continuation — 2026-12-11 14:43 EST

PR #5 remains DRAFT and unmerged. Exact source-hardening SHA `d8bacbb52b1ff4cf109bcdd575b2c96f3c59a691` passed Actions #302 / run `48861473131`: 36/36 source/security tests, HMAC and production build PASS; all 40 migrations plus quote functional/concurrency, role tests, finance preflight and ledger reconciliation passed on disposable PostgreSQL 16; non-disposable DB refusal passed; deployment was SKIPPED.

Autonomous source hardening completed without financial/runtime decisions: compliance Reports and Metrics CSV downloads now fail closed unless the admin-only `log_report_export` RPC succeeds first; Metrics now supplies the complete RPC signature instead of a best-effort partial call. Payment webhook ingestion failure logs no longer include the externally supplied event ID. Provider configuration remains browser-restricted by the committed migration/preflight. Production retention/log-sink verification remains a runtime gate, not claimed here.

Public LIVE proof is still unavailable. Fresh read-only web checks found no accessible/indexed `canadatoken.ca` or `/api/health` response and no indexed `canadatoken-pilot` workers.dev origin. Do not claim a deployed SHA. B-01/B-02, real PostgreSQL/restore-tested backup, CUBA-vs-CCT+CCPT, TAKATAK identity/MFA, PSP/legal/FINTRAC/sanctions and runtime SMTP/LIVE gates remain owner/external.

Per owner instruction, Google Drive and expired connector cards were not invoked or reconnected in this continuation. Drive notes remain unsynchronized until Matt restores access. GitHub is the only updated note surface for this pass. No merge, deployment, payment, Coolify access, reset, purchase, logout, email or other external send occurred.

## B-01/B-02 autonomous preparation — 2026-12-10

PR #5 remains DRAFT and unmerged. Re-verification of the pre-preparation head `644fae3d5e8943d4120e3c6fecb13e7023999acb` confirmed Actions #290 SUCCESS and deployment SKIPPED. The next decision-neutral preparation step was completed without Coolify or production access: `scripts/postgres-selfhosted/inventory-supabase-dependencies.mjs` now runs in CI and `docs/B01_B02_DEPENDENCY_INVENTORY_2026-12-10.md` records the current architecture surface.

Actions #291 inventory result: 146 source files; 45 Supabase client/server integration files; 5 service/admin-client files; 43 distinct RPC names, all defined in committed migrations; 43 relations, with only `mcp_access_logs` absent from committed relations; 7 auth methods; one Realtime consumer (`NotificationsPanel.tsx`); zero Supabase Storage consumers. This refresh neither selects Option A/B nor invents an adapter/runtime. It performs no database access or backup.

No further B-01/B-02 preparation can truthfully cross the owner/runtime boundary: B-01 requires Matt's architecture decision; B-02 requires the real PostgreSQL service plus an authorized restore-tested backup. CUBA-vs-CCT+CCPT, TAKATAK identity/MFA, PSP/legal/FINTRAC/sanctions and LIVE gates also remain owner/external. Do not infer or fabricate rate, fee, corridor, PSP or beneficiary configuration.

Google Drive remains BLOCKED: search/fetch of the Cuban Coin audit document and append retry returned an internal connector error again on 2026-12-10. Sync this checkpoint first when the connector recovers; do not claim Drive is current.

## Quote UI continuation — 2026-12-10

PR #5 remains DRAFT and unmerged. Exact UI/test SHA `458d23579ff3385649ab5d62761ed8460fcb3604` passed Actions #289 / run `48633869094`: off-server build/security/HMAC PASS; all 40 migrations on disposable PostgreSQL 16 PASS; functional quote tests PASS for conversion, Canadian merchant and Cuban merchant; real concurrency single-use quote test PASS; finance preflight, ledger reconciliation and non-disposable database guard PASS; deployment job SKIPPED.

The transfer UI no longer chooses a payment token/corridor locally for execution and no longer invokes `convert_cct_to_ccpt` or `purchase_product` directly. It requests `issue_transaction_quote`, rejects malformed/mismatched/expired quotes, binds the selected product and merchant to the server quote, runs the UI risk assessment from quoted debit amount/token, displays only server-returned debit, credit, rate, fee and expiry, and confirms only through `execute_transaction_quote`. Missing or expired quotes fail closed. No rate, fee, country, corridor, PSP or beneficiary was invented.

Google Drive sync is still BLOCKED: the existing audit Doc fetch and append both returned an internal connector error again after CI #289. Do not claim Drive is synchronized. Retry the existing audit document first when the connector recovers.

Open owner/runtime gates are unchanged: production Coolify PostgreSQL + restore-tested backup, B-01/B-02 architecture, CUBA vs CCT+CCPT, TAKATAK `cct` identity and transaction-bound MFA, PSP/legal/FINTRAC/sanctions, SMTP/runtime/LIVE. No production database access, merge, deployment or real payment occurred.

## Transaction quote continuation — 2026-12-10

PR #5 is a DRAFT and MUST NOT be merged or deployed without Matt's approval. Exact code/test SHA `bfa947bc8f7076c68d2fac26a51605acf650905e` passed GitHub Actions #284 (run 48625029029): build/security/HMAC passed; all 40 migrations applied on disposable PostgreSQL 16; functional quote tests passed for CCT→CCPT conversion, Canadian merchant CCT payment, and Cuban merchant CCPT payment; expired/replayed quotes fail; legacy direct purchase/conversion RPC execution is revoked from authenticated and service_role; real concurrent double execution produced exactly one conversion and the loser received `Quote already consumed`; finance preflight, ledger reconciliation, and non-disposable database refusal passed. Deployment job was skipped.

The quote contract is server-authored, user-bound, timestamped and expiring, locks the quote `FOR UPDATE`, revalidates current product/merchant/token/rate/fee terms, and consumes in the same transaction as financial execution. No production quote TTL or fee value is seeded. Missing settings fail closed; non-zero fees are refused until an approved fee-settlement ledger exists. No rate was fabricated in this work; conversion uses the repository's configured `cct_to_ccpt_rate`, while same-token merchant payments use the mathematical identity ratio 1:1.

Remaining before any LIVE use: wire the UI to issue/display/execute quotes; production Coolify PostgreSQL access and restore-tested backup; B-01/B-02 architecture decision; CUBA vs CCT+CCPT product decision; TAKATAK `cct` identity and transaction-bound MFA; PSP/legal/FINTRAC/sanctions approvals; SMTP/runtime/LIVE verification. No production DB was accessed or mutated; no payment or deployment occurred.

Google Drive synchronization is BLOCKED by connector failure: fetch of the existing Cuban Coin audit document, append to it, and fallback native-Doc creation all returned an internal connector error on 2026-12-10. Do not claim Drive notes are synchronized. First retry the existing audit document when connector access returns, append this exact checkpoint, and read it back.

## Relève — 2026-12-11 17 h 50 HNE (Taktak, Claude Opus 5.5)

- **Revérifié en direct** : `canadatoken.ca` (Firecrawl, `maxAge 0`, 2026-12-11 ≈ 17 h 40 HNE) sert toujours « FairTrade Crypto » (0,87 $, 87,2 M$, 24 582 détenteurs, 12,5 % APY, BUY NOW). Note Drive « clones-ppp-partout-2026-12-11 » (autre agent) : l'application Coolify **static-sites** `g3v2a2r0xohtcpsdnmkjk4ip` sert `canadatoken.ca` (gardée intacte) → c'est là que la page d'attente de la PR #3 doit remplacer le contenu (B-03, décision de Matt).
- `main` `41629c7` (CI #280 SUCCESS), inchangé depuis le 10. PR #3 `3cefe69` et #4 `453b65f` : CI SUCCESS, `clean`, non fusionnées. PR #5 (autre agent) mise à jour 19 h 47 UTC, non touchée. PR #2 brouillon `dirty`.
- Registre Drive « Supabase Exit » (décision Matt/Taktak 2026-12-09) : migrer tous les projets sauf takatak-v1 et ALKAO vers PostgreSQL sur Coolify ; ne précise pas A (Supabase auto-hébergé) ou B (PostgreSQL seul) pour CCT → B-01 reste à confirmer.
- **Fait (branche `taktak/notifications-realtime-20261211`)** : point ouvert du registre — `public.notifications` n'était dans aucune publication Realtime. Migration non appliquée `20261211220000` (idempotente ; sans effet sur PostgreSQL seul) ; `NotificationsPanel` : état vidé au changement de compte, réponses périmées ignorées, canal par utilisateur, relecture 60 s si le temps réel est indisponible. T11 (publication + RLS destinataire, autre utilisateur et anon exclus) ; banc PASS avec et sans publication ; preuve négative (sans la migration, T11 échoue).
- Aucun courriel, aucune fusion, aucun déploiement, aucune mutation de base réelle.

## Relève — 2026-12-11 01 h 45 HNE (Taktak, Claude Opus 5.5)

- **Vérifié en direct** : `canadatoken.ca` sert toujours « FairTrade Crypto » (0,87 $, 87,2 M$, 24 582 détenteurs, 12,5 % APY, BUY NOW) — WebFetch 2026-12-11 ≈ 01 h 25 HNE. `main` `41629c7`, CI #280 SUCCESS.
- PR #3 (page d'attente) et PR #4 (suivi de livraison) **rebasées** sur `41629c7` : CI SUCCESS (build + banc PostgreSQL 16, 40 migrations, T1–T10) sur `3cefe69` et `a5da6ae` ; mergeable `clean`. Non fusionnées par l'agent. Fusionner #3 puis #4 (la seconde pourra demander un rebase du WORKLOG).
- PR #5 (devis de transaction à usage unique, autre agent, brouillon) : non touchée.
- **Accès manquants dans cette session** : navigateur Claude in Chrome non connecté (donc aucun accès Coolify) ; jeton API Coolify absent (O-19) ; projet Supabase CCT absent du compte connecté ; SMTP absent ; crédits Firecrawl épuisés pour la journée (vérification faite par WebFetch).
- Aucun courriel envoyé (consigne du 2026-12-11), aucun déploiement, aucune mutation de base réelle.

## Relève — 2026-12-09 (Taktak, Claude Opus 5.5)

- **Vérifié en direct le 2026-12-09 ≈ 09 h 10 HNE** : `main` `983de6e`, CI #271 verte. `canadatoken.ca` et `www` → **209.145.49.63 = vps2 Coolify** (fichier Drive d'hébergement) ; la page « FairTrade Crypto » trompeuse (prix, capitalisation, staking, `BUY NOW`) est **toujours en ligne**, `/api/health` 404. PR #3 (page d'attente) **non fusionnée** — remise à jour sur `main`. PR #2 (autre agent) en brouillon.
- Base CCT : projet Supabase `nndsraaxbmfqkcruxobl` absent du compte connecté (constat du 2026-12-06) ; aucun accès PostgreSQL Coolify ; aucune mutation.
- Ajout (branche `taktak/order-fulfillment-timeline-20261209`) : analyse concurrent **Katapulk** + suivi de livraison des commandes (migration non appliquée `20261209090000`, RPC propriétaire, frise client, contrôle commerçant, T10 + preuve négative). 40 migrations, banc local T1–T10 + preflight + réconciliation PASS.
- CI PR #4 (`5c49f11`) : build + banc PostgreSQL SUCCESS ; CI PR #3 (`0a7df94`) : SUCCESS ; les deux fusionnables proprement, non fusionnées par l'agent.
- Courriel « TERMINÉ — cuban-coin-cad » **non envoyé** : SMTP impossible depuis la session (aucun identifiant SMTP, aucun client, hôtes SMTP injoignables) ; règle : pas d'autre canal. Note Drive : « 2026-12-09 — Cuban Coin CAD (cuban-coin-cad) — Relève LIVE, Katapulk et suivi de livraison — Taktak ».
- **Prochaine action** : Matt : fusionner PR #3 et retirer la page trompeuse sur vps2 (B-03), puis B-01/B-02/B-04 ; décision produit CUBA vs CCT/CCPT ; PSP/légal/`cct`/MFA. Écarts Katapulk suivants : avis SMS/WhatsApp (oui de Matt), photo de livraison (stockage privé), panier multi-commerçants (conception).

## Integration PR #9 sur main après #3 — 2026-12-12

- Correctif repris de PR #9 sur la tête main post-PR #3.
- Migration `20261212020000_fix_security_definer_guards.sql`: gardes KYC/litiges en `SECURITY INVOKER`, écritures navigateur directes révoquées sur `kyc_cases`/`disputes`, `open_dispute` réparée sans introduire un statut de commande inexistant.
- T13 prouve le refus des écritures directes et le maintien des RPC submit/open/respond.
- À appliquer à la vraie base uniquement après sauvegarde restaurable; vérifier l'historique KYC suspect et toute valeur hors migrations sur `order_status`.

## Relève LIVE — 2026-12-06 13 h (Taktak, Claude Opus 5.5)

- **Vérifié en direct le 2026-12-06 ≈ 13 h 15 HNE (Taktak)** : `canadatoken.ca` → 209.145.49.63 (nginx/1.27.5, serveur distinct du Coolify de Food Hub 31.220.96.134). `/` = HTTP 200 page « FairTrade Crypto » **hors dépôt**, avec prix/capitalisation/détenteurs/staking non vérifiés et bouton « BUY NOW ». `/api/health` = **404** : l'application CCT n'est **pas** déployée.
- Base : le projet Supabase CCT `nndsraaxbmfqkcruxobl` **n'apparaît pas** parmi les 5 projets du compte Supabase connecté (FESTI ICE, takatak-foodhub, TAKATAK STAGING, TAKATAK User Official Dashboard V1, ALKAO) → aucune vérification des migrations réellement appliquées possible ; aucune mutation.
- `main` `60512a7` : CI #265 verte. PR #1 fusionnée (`c4b69d0`, 2026-12-06 15 h 48 UTC).
- Ajouté (branche `taktak/live-site-holding-20261206`) : `deploy/holding-page/` — page d'attente bilingue conforme, **non publiée**, + `tests/holding-page.test.mjs` (en CI).
- **Prochaine action** : Matt décide B-03 (remplacer/couper la page trompeuse sur 209.145.49.63) ; puis B-01/B-02 (cible Coolify, accès base, sauvegarde) ; PR #2 (filtres d'historique, autre agent) est en conflit — à rebaser par son auteur.

## Post-merge handoff — 2026-12-06

PR #1 is merged. Current main SHA: `c4b69d0358b8a3321fe27af65bd836b877cae246`. Run #259 on the exact PR head succeeded: TanStack build, security/HMAC checks, 39 SQL migrations on disposable PostgreSQL 16, T1–T9, finance preflight, ledger reconciliation and negative non-disposable database guard. Pilot/deployment job skipped. Main push CI #260 was running at the last status check.

The new fulfillment profile and competitor analysis are in main, but not LIVE. No actual Coolify database was accessed or mutated. Remaining owner blockers: B-01 choose self-hosted Supabase stack vs PostgreSQL-only/app server; B-02 grant access to the existing Coolify PostgreSQL service and a restore-tested backup; PSP-native signature/provider contract, FINTRAC/sanctions/BCC/legal approval, TAKATAK `cct` identity and transaction-bound MFA; resolve the Drive CUBA token spec vs GitHub CCT/CCPT product scope. Do not mint mainnet or enable real-money flows until these are confirmed.


## P0 product decision — Drive CUBA token vs GitHub CCT/CCPT (2026-12-06)

Drive's historical token sheet says CUBA (SPL, 9 decimals, 1B initial supply, payments/exchange/loyalty); current GitHub README/ADRs define CCT and CCPT as closed-loop approved-merchant credits with Solana devnet only. Do not infer these are interchangeable. No token mint, mainnet launch, liquidity pool, exchange listing or wallet conversion is performed until Matt confirms the canonical token/product specification and the required legal/provider approvals. This decision is separate from B-01/B-02 Coolify database access.

## Exact-SHA verification update — 2026-12-06

- Branch `taktak/postgres-selfhosted-harness`, SHA `8ea4deec9b636c073da19bef715729ee95021612` — GitHub Actions run #254 succeeded. Build job: source/security + migration syntax checks, canonical HMAC tests and TanStack build all passed. PostgreSQL 16 disposable harness: 39 migrations applied, role tests T1–T9, read-only finance preflight and ledger reconciliation passed; negative test confirmed refusal of non-disposable database. Pilot/deployment job skipped.
- This does NOT verify Coolify's real PostgreSQL service, backup/restore, provider-native callbacks, legal approval, `cct` identity/MFA, or a live deployment. PR #1 remains draft and unmerged. Main is unchanged at `7d5a9b18bbc3bdd4c9abbe6b8a0d2b2c1baaefb0`.

## Feature continuation — 2026-12-06 (TropiPay marketplace gap)

On branch `taktak/postgres-selfhosted-harness` / PR #1, added competitor-derived merchant fulfillment transparency: migration `20261206100000_merchant_fulfillment_profiles.sql`, owner dashboard form, approved merchant storefront policy display, source contract test and PostgreSQL role test T9. Values include minimum order, delivery fee, fulfillment modes, service regions and estimated timing. Competitor evidence and remaining differentiators are in `docs/COMPETITOR_GAP_ANALYSIS.md`. Current branch HEAD at this feature handoff is `ff13eca9e78f8814267b0fe1380a54b74d38f8c4`; Actions run #248 was pending at the last read. Re-query exact branch SHA and run status before claiming verification. No real DB mutation, merge, payment, external message or deployment. Remaining: provider-backed gift cards/top-ups, merchant order status timeline, expiring checkout links and immutable FX quote receipt are backlog only; all require provider/security/legal approval where applicable.

## Relève prioritaire — 2026-12-06 (GPT-6) — PR #1, LIVE et accord par opération

**État GitHub vérifié au début de la relève :** `main` `7d5a9b18bbc3bdd4c9abbe6b8a0d2b2c1baaefb0`; branche de la PR nº 1 `taktak/postgres-selfhosted-harness`, SHA avant cette mise à jour : `16c62438ce2e4355f6d4eb628e0358553f4a3cd0`. **PR #1 en brouillon, non fusionnée**. Les changements de relève font avancer ce SHA : le reconsulter avant toute opération.

**Réconciliation Drive :** le journal `2026-12-06.md` confirme la règle « aucun achat, aucun envoi externe sans le oui de Matt par item, LIVE seulement, PostgreSQL sur Coolify, ni WordPress ni MongoDB ». L'inventaire GitHub Drive `inventaire-github-2026-11-14.md` est historique et son statut PR/CI n'est plus actuel. Aucun fichier Drive n'a été modifié; aucune communication externe n'a été envoyée.

**Fait dans cette continuation, sur la branche déjà ouverte (pas sur main) :**
- `.github/workflows/cct-ci.yml` : `deploy_pilot.if` commence par `false &&` pour interdire **tout** déploiement automatique, même si les deux variables de publication persistantes sont actives. Une publication future nécessitera une décision de Matt sur **chaque SHA et destination LIVE**, et un nouveau changement de code approuvé. Pas de publication ni d'opération financière effectuée.
- `tests/security-contracts.test.mjs` : tests de non-régression pour ce verrou et pour l'interdiction d'exécuter le banc de migrations sur des bases non jetables.
- `scripts/postgres-selfhosted/apply-migrations.sh` : la base doit effectivement être nommée `cct_harness`; elle doit être vide de tables applicatives **dans tous les schémas non système**, pas seulement `public`. Le filtre exclut `pg_catalog`, `pg_toast`, `pg_temp` via `schemaname !~ '^pg_'`; un accès SSH local à une vraie base n'est plus considéré comme suffisant.
- `.github/workflows/cct-ci.yml` : test négatif supplémentaire sur la base `postgres` pour prouver que le banc refuse une base non jetable **avant toute migration**.
- `docs/DECISIONS.md`, `docs/PROJECT_STATUS.md`, `docs/TASK_QUEUE.md`, `docs/DEPLOYMENT.md` : sources et contrôles de publication actualisés.

**Preuves :** Actions #225 a réussi sur main, #227 sur la PR avant ces modifications, et #231 sur le verrou de déploiement et les documents ; compilation, HMAC et banc PostgreSQL 16 réussis sur ces SHA. **Ne pas extrapoler aux commits ultérieurs** : les dernières exécutions doivent être consultées après ce journal et les tests supplémentaires. Aucun SHA ni service LIVE confirmé : `https://canadatoken.ca/` et `/api/health` restent inaccessibles depuis la vérification externe. Aucun accès/mutation DB Coolify. Les 38 migrations testées en CI concernent un PostgreSQL **jetable**, pas la base réelle. Pas d'achat, aucune communication externe, aucun transfert, aucun merge ou déploiement.

**Blocages réels et prochaine action exacte :**
1. Vérifier la CI sur le SHA **final** de la branche PR #1 (tests Node, 3 HMAC, compilation et banc/épreuve négative PostgreSQL) ; corriger toute erreur réelle, sans assimiler un banc jetable à LIVE.
2. **B-01** : Matt choisit A (pile Supabase auto-hébergée sur Coolify) ou B (PostgreSQL seul et serveur applicatif avec identité TAKATAK). Ne pas présumer son choix.
3. **B-02** : accès au PostgreSQL Coolify EXISTANT, inventaire de ses rôles, sauvegarde réellement restaurable et autorisation spécifique avant toute mutation.
4. Confirmer origine, santé, TLS et SHA **LIVE**, contrat PSP signé, sanctions/FINTRAC/conseil, identité TAKATAK `cct` et MFA transactionnelle. Les faux crédits bancaires, rapprochements manuels et paiements non prouvés restent fermés.
5. **Ne pas fusionner cette PR, ne rien acheter, ne rien envoyer à un tiers et ne rien publier** sans « oui » spécifique de Matt pour chaque acte. Actualiser l'état GitHub et Drive après la décision.

---

## Relève — 2026-12-05, 23 h (Taktak) — PR #1 ouverte en brouillon

**Départ :** `main` `7d5a9b1`, aucune PR/issue. **CI rétablie** (run #225 vert). Branche `taktak/postgres-selfhosted-harness` → https://github.com/takatakca/cuban-coin-cad/pull/1 (ne pas fusionner sans Matt).

**Fait :** banc PostgreSQL 16 (`scripts/postgres-selfhosted/`) : 38 migrations OK, tests T1–T8 OK, preflight et réconciliation PASS ; job CI `postgres_harness` ; nouvelle migration non appliquée `20261205230000` (écritures admin navigateur sur `merchant_balances`/`payment_webhook_events`, suppression `refunds`) avec preuve négative ; preflight étendu ; outil MCP `list_marketplace_listings` corrigé ; `docs/POSTGRES_COOLIFY_MIGRATION.md`.

**Bloqué :** B-01 choix A/B par Matt ; B-02 accès PostgreSQL Coolify + sauvegarde testée ; portes PSP/légales/`cct`/MFA inchangées.

**CI de la PR #1 :** run #226 (`47605548650`) vert — build, banc PostgreSQL 16 (38 migrations, T1–T8, preflight, réconciliation) ; pilote sauté.

**Prochaine action :** après accord de Matt, fusionner ; puis, avec B-01/B-02, restaurer une copie de la base actuelle sur une base Coolify de préproduction et y rejouer le banc. — Taktak

## Successor handoff — 2026-12-05 (current instruction and verified checkpoint)

**Fresh main HEAD:** `1cae5d99ad4db10f9695048521b4de9fd4ecdbe9`; the 2026-12-04 Drive inventory independently lists the same abbreviated SHA. **No open PRs or issues.** Latest observed GitHub Actions run #218 failed before any steps because no hosted runner was assigned; the pilot deployment was skipped. Do not label this a code compile failure or rerun identical zero-step attempts.

**Current owner instruction supersedes older target assumptions:** database = self-hosted PostgreSQL on Coolify; MongoDB prohibited. Existing repo is still Supabase-client/Cloudflare-oriented. No matching Coolify service/database was available to this audit, and no DB was touched. This is the first architecture blocker: verify the existing Coolify PostgreSQL service and restore-tested backup, then map Supabase Auth/RLS/RPC/storage usage and SQL migrations to the approved self-hosted PostgreSQL application architecture. Do not run any pending migrations against an assumed or unrelated project.

The prior 16 October finance/security migrations remain unapplied/source-only per the previous handoff. PSP-native signature adapter, approved provider contract, legal/FINTRAC/Canada–Cuba sanctions clearance, TAKATAK `cct` identity authorization and transaction-bound MFA remain open gates. No production deployment, live payment, payout, cash-out, mainnet or public trading was verified. Root `.env` was not opened; no Stripe key was modified.

Next: obtain authorized Coolify/PostgreSQL access and provider architecture evidence; restore GitHub runner allocation; then implement/verify the database/runtime migration, financial SQL controls and tests before an approved live pilot. Record exact SHA and evidence. — Taktak

## Final continuation — 2026-10-16 (wallet rotation guard ordering)

**GitHub SHA just before this handoff append:** `dd84f5f986e3cf043c1baa93e50d81c8e547b86e`. Re-read
current `main` after the final worklog update.

The unapplied `20261016150000_remove_untrusted_guard_guc.sql`
received one more defensive change: its merchant-field trigger now
invalidates `solana_wallet_verified` and its timestamp **before**
checking whether the caller is a trusted admin/service role. This
prevents even an accidental privileged address rotation from carrying
the previous destination's verification onto a new address. Existing
privileged changes to unrelated fields remain authorized.
`tests/security-contracts.test.mjs` now asserts that this wallet
verification reset precedes the privileged short-circuit.
Five latest targeted source assertions passed. No PostgreSQL role
test or complete CI build has run; code remains unverified in the
actual inaccessible CCT database, and no financial deployment occurred.

---

# Authoritative handoff — 2026-10-16: merchant/profile guard privilege boundary

**Repository:** `takatakca/cuban-coin-cad` | **authorized publication branch:** `main`.
**Verified GitHub HEAD before handoff/worklog commits:** `be0428dac0b5a11fb4c8d805bdcd4579675f0322`.
**Source work completed and pushed, production NOT deployed.**
The historical sections below are preserved; this is the most recent.

## Completed task and files changed

- Identified a privileged field-guard bypass still present in
  `20261014194000_financial_client_write_boundary.sql`, where
  `guard_bypass()` accepted a transaction-local
  `current_setting('app.guard_bypass')='on'` for ordinary authenticated
  callers. The old `merchant_set_solana_wallet` explicitly set that
  flag. A custom GUC must not be accepted as administrator authority.
- Created **new, unapplied** `supabase/migrations/20261016150000_remove_untrusted_guard_guc.sql`.
  The only valid bypass is verified JWT `service_role` or an
  authenticated database-recognized administrator. Replaced
  `guard_merchant_admin_fields`: a merchant owner may rotate their
  Solana destination while the old wallet verification resets to false
  and NULL timestamp; merchant country, ownership, status, risk and
  settlement approvals remain protected.
- Replaced `merchant_set_solana_wallet(uuid,text)` with an owner-scoped
  SECURITY DEFINER RPC that validates destination address shape and
  no longer calls `set_config` or approves an address automatically.
- Updated `scripts/finance-release-preflight.sql` to inspect live
  function definitions with `pg_get_functiondef` for unsafe GUC
  references, reject bypass EXECUTE grants, and require appropriate
  merchant wallet RPC privileges. Corrected regex syntax before push.
- Extended `tests/security-contracts.test.mjs` to **26** security
  source tests, asserting no GUC dependence and safe address rotation.
  Original 2 SQL quote-lint and 3 Bun HMAC tests remain.
- Updated canonical `docs/PROJECT_STATUS.md`, `docs/TASK_QUEUE.md`,
  `docs/DEPLOYMENT.md`, `docs/DECISIONS.md`, this handoff, and
  the top `WORKLOG.md` claim. No other agent's work was discarded.

## Verification performed / errors and known blockers

- Queried `AGENTS.md`, worklog, handoff, queue, five docs,
  GitHub `main`, current commit history, open PRs/issues (none),
  SQL triggers, merchant wallet RPC and existing CI workflow.
- **12 source-level checks passed**: previous vulnerability present;
  new JWT/database-admin gate; no client GUC or definer-owner role
  assumption; merchant jurisdiction/risk/ownership immutable;
  address rotation invalidates previous wallet verification;
  merchant RPC checks ownership without `set_config`;
  finance preflight detects old bypass; SQL quotes balanced;
  source regression exists. This is NOT a PostgreSQL JWT test
  or a successful application build.
- GitHub Actions run **#212**, ID `38953112356`, on pre-handoff SHA:
  `Verify off-server build` FAILED with **zero steps and no runner
  assigned**. Cloudflare guarded pilot SKIPPED. Hosted runner root
  cause still unknown (billing/allowance/policy/runner configuration
  requires GitHub account access). Do not claim compilation success.
  Last historical green #79 was on an earlier SHA.
- Correct CCT Supabase reference exists in private repo configuration
  but matches **none of five** connected projects. No project was
  created, migrated, backed up or mutated. Never use an unrelated
  TAKATAK organization's database.
- Total **37 SQL files**, including **16 unapplied October 2026
  financial/security migrations** (last:
  `20261016150000_remove_untrusted_guard_guc.sql`).
- No PSP-native bank signature adapter, real outbound payment proof,
  transaction-bound MFA, authorized TAKATAK identity entitlements,
  finance legal/FINTRAC/sanctions approval, latest production build,
  Cloudflare pilot or deployed site SHA has been verified.
  The prior no-fake-deposit-credit and no-fake-merchant-payout RPC
  locks remain required. No credentials were exposed.

## Current task / exact next action

1. Read current `main` SHA and most recent Actions **jobs**. GitHub
   account owner must restore runner startup/billing/Actions policy
   access. Once a real runner starts, require green
   `node --test tests/security-contracts.test.mjs tests/sql-migration-syntax.test.mjs`,
   `bun test tests/payment-signature.test.ts` and `bun run build`
   on that exact SHA. Do not repeat identical zero-step jobs.
2. Owner enables the correct **existing CCT Supabase** project and
   independently verifies it. Back up and inspect current database,
   grants and historical ledger before any SQL changes. Then, after
   approved finance review, apply **all 16** October migrations in
   timestamp order, not a subset.
3. On that real CCT PostgreSQL deployment, run
   `scripts/finance-release-preflight.sql` and
   `scripts/finance-ledger-reconciliation.sql` read-only. With real
   authenticated JWT, verify that `SET LOCAL app.guard_bypass='on'`
   does NOT permit changing merchant status, country, risk, owner,
   settlement approvals or `profiles.phone_verified`. Verify
   merchant-owned Solana address rotation clears prior verified state,
   and nonowner/invalid address fails. Verify anonymous users cannot
   execute wallet RPC.
4. Confirm former manual paid-state / fake webhook match / arbitrary
   deposit credit paths remain denied under anon/authenticated/service
   roles. Test real financial RLS, replay, bank matching, historical
   payout balances, idempotency and ledger conservation. If any check
   fails, stop — do not deploy finance to production.
5. Implement vetted PSP-native signature and verified payout adapter,
   TAKATAK master `cct` identity contract, transaction-specific
   server-bound MFA and regulatory/Canada–Cuba sign-offs. Only after
   these approvals use the existing **guarded Cloudflare** pilot and
   verify that the actual HTTPS `*.workers.dev/api/health` release SHA
   matches GitHub. Do not change production DNS prematurely.
6. On every new session, update five canonical docs and WORKLOG with
   the **actual**, freshly queried GitHub SHA and tested deployment
   evidence; do not imply background self-restart or 100% completion.

---

# Current authoritative handoff — 2026-10-15, bank evidence integrity

> This is the newest handoff. Older entries below are historical. Read the
> actual GitHub branch HEAD before continuing, since final handoff/worklog
> commits necessarily change the SHA.

**Repository:** `takatakca/cuban-coin-cad`, authorized `main`.
**Last verified pushed code/doc SHA before this handoff:** `17b99f07c96d8266f574abcf39648448c07b6ae2`.
No open PRs/issues at session start. The existing product was preserved.

## Tasks completed and files modified — all pushed to GitHub

1. **External merchant settlement:** new October migration
   `20261015202000_disable_unverified_external_settlement_paid.sql` denies
   exposed PUBLIC/anon/authenticated/service_role EXECUTE on
   `admin_mark_settlement_paid(uuid,text,text)`, which previously accepted
   a typed reference without independent PSP/bank verification.
   `src/components/admin/SettlementsTab.tsx` no longer shows a
   fake "Mark paid" action; it explains that verified provider evidence
   is required.
2. **Customer bank deposit credits:** new October migration
   `20261015203000_disable_unverified_manual_deposit_credit.sql` denies
   the same exposed roles from calling `confirm_deposit(uuid)`, which
   previously minted wallet credits on a manual admin click.
   `src/routes/admin.tsx` has no "Confirm" button.
3. **Safe deposit reconciliation/rejection:** the 20:30 migration also
   replaces `admin_set_deposit_recon`: authenticated admin may record
   `needs_review`/`rejected` or add bank reference/notes; may NOT
   assert `confirmed`/`matched`. `rejected` updates deposit status
   inside the trusted audited RPC (instead of a revoked browser UPDATE).
   Bank-reference-only updates do not try to INSERT a notification with
   a NULL required title. Audit logs do not repeat the bank reference.
4. **Manual webhook matching:** the prior
   `admin_match_webhook_event(uuid,uuid)` let an admin associate any
   provider event and deposit as processed/matched with no amount, sender
   or reference verification. The new 20:30 migration revokes exposed
   EXECUTE, and `src/routes/admin.tsx` removes "Match" action in
   favor of "Needs verified provider evidence".
5. `scripts/finance-release-preflight.sql` now fails if any of these
   three unsafe paid/matching RPCs remain accessible to exposed API roles;
   safe admin reconciliation permissions remain checked.
6. `tests/security-contracts.test.mjs` expanded to **25** code-source
   regressions; prior `tests/sql-migration-syntax.test.mjs` has 2 lint
   tests and `tests/payment-signature.test.ts` 3 real HMAC tests.
7. All five canonical docs updated:
   `docs/PROJECT_STATUS.md`, `docs/TASK_QUEUE.md`,
   `docs/AGENT_HANDOFF.md`, `docs/DEPLOYMENT.md`,
   `docs/DECISIONS.md`, plus `WORKLOG.md`.

## Verified actual outcomes (not claims of deployment)

- Retrieved `main`, workflow history, current and prior code,
  `AGENTS.md`, handoff, worklog, open PRs/issues. No new PRs/issues
  were found.
- Source inspection verified **11** conditions covering all three
  blocked RPCs, status-guarded reconciliation, working admin reject,
  removed UI buttons, and financial preflight checks. These are
  source-presence assertions, NOT a passing full CI/build or DB tests.
- GitHub Actions #199 (`38844482945`) failed before ANY build/test
  step, with no hosted runner name assigned; `deploy_pilot` skipped.
  Older #79 (`38623753226`) was last previously verified green
  build on a historical SHA. No current-SHA successful build claimed.
- Supabase project scope rechecked: five accessible projects; the
  CCT project configured in repository does **not** match any connected
  project. No financial migration, PostgreSQL audit, JWT/RLS integration
  check or real ledger review was performed. Do not use another
  TAKATAK vertical's database.
- Total `supabase/migrations`: **36 SQL files**, including **15**
  October finance/security migration files; both new files remain
  unapplied. No Cloudflare pilot/public domain deployment verified.
- Real bank/PSP-native verified callbacks and outbound merchant payout
  proof are NOT implemented/approved, nor are transaction-specific
  MFA, TAKATAK master entitlement contract or regulatory/sanctions
  clearances. No live payments, cashout, public trading or mainnet
  action was initiated. No secrets were copied to logs/docs.

## Current task / exact next action for another agent

1. Fetch latest `main` SHA and Actions jobs. Account owner must fix
   zero-step hosted runner allocation/Actions billing/policy. Then run
   the existing workflow end-to-end:
   `node --test tests/security-contracts.test.mjs tests/sql-migration-syntax.test.mjs`,
   `bun test tests/payment-signature.test.ts`, `bun run build`.
   Fix any genuine failures and obtain green exact-SHA evidence.
2. Owner of the correct **existing** CCT Supabase project must grant
   access (do not create a billable database). Prove project ID, back up,
   inspect applied migration history, historic deposit ledger,
   settlements/refunds, and provider configuration.
3. Apply all **15** October migrations chronologically ONLY after
   finance/security approval, and run both
   `scripts/finance-release-preflight.sql` and
   `scripts/finance-ledger-reconciliation.sql` in read-only mode.
   Test anon/authenticated/service-role denial for payout paid,
   manual deposit credit, and unsafe manual event match. Test
   `needs_review`, rejected, and bank-reference-only admin flows
   against actual JWT roles; ensure no wallet credit occurs.
4. Design and integrate a REAL PSP-native webhook verifier and
   external settlement confirmation adapter with signed provenance,
   amount/currency/sender match, idempotency, audit and permissions.
   Supply regulatory/PSP/Canada–Cuba sanctions signoff and TAKATAK
   `cct` master identity/entitlement contract; implement server-bound
   MFA. Until then, the three manual paid/match paths stay disabled.
5. Once all launch gates are verifiably met, use only the guarded
   Cloudflare `cct-pilot` job with approved flags and a verified
   HTTPS `*.workers.dev` CCT_PILOT_URL; compare live `/api/health`
   release SHA to GitHub. Do not route canadatoken.ca until approved.
6. Document actual tested outcomes and deployment in the five
   canonical docs and close worklog; never claim the project is 100%
   done without the real DB/PSP/CI/deploy evidence.

---

# Authoritative handoff — 2026-10-15 (fraud, OTP, wallet nonce)

> This section is newer than the historical handoffs preserved below.
> Recheck GitHub `main` before every action. No agent scheduler or external
> orchestrator was configured in this session.

**Repository:** `takatakca/cuban-coin-cad`, branch `main`.
**Last verified Git SHA before this handoff update:** `8bb951be8b42b24f95b3fc88b60ea95584ae89ca`.
Handoff and worklog edits will advance HEAD. Open PR/issue search: none.

## Last successful tasks / actual files changed

- NEW `supabase/migrations/20261015200000_secure_fraud_and_notification_rpcs.sql`.
  The May 2026 `record_fraud_event` SECURITY DEFINER RPC accepted arbitrary
  user IDs and had default PUBLIC EXECUTE; server-only/service-role permission
  now prevents browser-forged victim compliance flags. `create_notification`
  now allows only authorized service/admin notices and restricted self
  "Transfer instructions ready" informational notices. No arbitrary
  cross-user or fabricated payment-success notification.
- `src/lib/twilio.functions.ts`: audited OTP send must belong to the exact
  (authenticated user, E.164 phone) pair and be less than 10 minutes old
  before verification; audit read/write errors fail closed; five failed
  attempts in the time window block further checks. This is not
  transaction-bound MFA.
- NEW `supabase/migrations/20261015201000_solana_wallet_nonce_binding.sql`.
  Earlier wallet-link RLS let users INSERT/UPDATE their own `verified`
  columns. New grants prohibit browser writes. The old
  `mark_solana_wallet_verified(uuid,text)` RPC is revoked for all exposed
  roles, including service_role. New service-only
  `mark_solana_wallet_verified(uuid,text,text)` requires the precise
  signed, unexpired nonce, updates/consumes it atomically and refuses
  stale, rotated, concurrent or reused challenges.
- `src/lib/solana.functions.ts`: verify signer public key and signature
  byte lengths (32/64), 10-minute issued nonce freshness and pass the exact
  verified nonce into the privileged new RPC. Wallet ownership proof does
  NOT confirm a blockchain transaction.
- `scripts/finance-release-preflight.sql`: added fraud/event RPC grants,
  legacy wallet verifier rejection, untrusted wallet-link INSERT/UPDATE
  denial and new 3-argument verification role checks.
- `tests/security-contracts.test.mjs`: now **22** source contract checks;
  `tests/sql-migration-syntax.test.mjs` has **2** SQL delimiter checks;
  `tests/payment-signature.test.ts` retains **3** real HMAC tests.
  These tests have NOT run on the latest SHA, and are not substitutes for
  PostgreSQL authenticated JWT/role checks.
- Canonical docs updated: `docs/PROJECT_STATUS.md`, `docs/TASK_QUEUE.md`,
  `docs/DEPLOYMENT.md`, `docs/DECISIONS.md` and this handoff;
  `WORKLOG.md` finalized at the end.

## Verification and deployment reality

- Queried current GitHub `main`/commits, agent log, handoff, workflows,
  open PRs/issues, legacy SQL definitions and current RPC source.
- Thirteen targeted **source assertions passed** for fraud RPC grants,
  self-only notifications, OTP account+phone binding, failure limits,
  wallet direct-write denial, old RPC block, signed nonce consumption,
  10-minute expiry and server invocation. These are presence/source
  checks, NOT a successful build or DB integration test.
- Latest sampled Actions run #173 (`38799649144`): failure with no
  assigned runner and ZERO build/test job steps; guarded pilot skipped.
  Newest changes cannot be declared CI-passing. Last older green CI
  remains run #79 (`38623753226`) at
  `f394dd788cec12b21d5c367b76c54482504f19c4`.
- Supabase connector lists five accessible projects, but not the project
  referenced in the CCT repository config. No CCT DB migration, backup,
  SQL/RLS test, webhook ingestion or ledger check was performed.
- Public `https://canadatoken.ca/api/health` could not be accessed to
  confirm a deployed version. No Cloudflare, MochaHost or Contabo deploy
  is claimed; no real payments, cash-outs, mainnet or Solana transfer
  confirmations enabled.
- Now **34** SQL migrations in the repo, including **13** October
  finance/security migrations, none applied by this agent.
- Regulatory/FINTRAC, sanctions, payment provider contracts and native
  signature adapter, TAKATAK authorized `cct` identity entitlement, and
  transaction-bound server MFA remain required external/product gates.
  No secrets were exposed or copied.

## Current task / next exact action for successor

1. Read this handoff and WORKLOG; fetch the *newest* `main` HEAD.
   Get latest Actions run/job details. GitHub account owner must resolve
   zero-step hosted-runner allocation/billing/policy problem. Only after
   correction run `node --test tests/security-contracts.test.mjs
   tests/sql-migration-syntax.test.mjs`, `bun test
   tests/payment-signature.test.ts` and `bun run build`; correct any
   genuine code errors revealed. Do not rerun identical no-runner
   failures indefinitely.
2. Confirm access to the exact pre-existing **CCT** Supabase project;
   do not use one of the five other TAKATAK projects and do NOT create
   a new billable project. Back up and inspect schema, grant history,
   historical ledgers, settled merchant payouts and auth roles.
3. Apply the **13** October migrations in timestamp order after
   finance review. Run `scripts/finance-release-preflight.sql` and
   `scripts/finance-ledger-reconciliation.sql` in read-only mode,
   negative authenticated/anon API tests (fraud spoofing, wallet-link
   forged verified status, phone verification, old RPC), and nonce
   replay/concurrency tests with real signatures and database state.
4. Implement remaining provider-native signed adapter, server-bound MFA,
   TAKATAK identity contract, Solana on-chain devnet payment verifier
   and compliance approvals; keep the previous no-go gates active.
5. Only after technical/financial authorization, configure the existing
   guarded `cct-pilot` deployment, verified isolated
   `CCT_PILOT_URL`, scoped Cloudflare credentials and environment
   approvals. CI must compare live `/api/health` SHA with the deployed
   GitHub SHA, smoke test and record true deployment URL/ID.
6. Update the five docs and agent worklog with precise evidence and
   fresh commit SHA before a session ends.

---

# Current handoff — 2026-10-15, live deploy SHA gate

**Repository:** `takatakca/cuban-coin-cad` (authorized `main`).
**Last checked SHA before this handoff update:** `b46e682e0112904f0355efd4108b64bc44d2d4dc`.
Always re-fetch `main` after this handoff and the WORKLOG update;
do not use historical handoff SHAs as the deployment target.
No open PRs/issues at the session start.

## Latest task completed / code files changed

1. Fixed a **fatal malformed PostgreSQL dollar quote** in the unapplied
   `supabase/migrations/20261014190000_harden_settlement_reservations.sql`
   function `admin_review_settlement`. Correct `AS $$` / `$$;` confirmed
   in GitHub after commit; no finance SQL deployed.
2. Added `tests/sql-migration-syntax.test.mjs` and included it in
   `.github/workflows/cct-ci.yml`. Independently read **all 32**
   migration files through the GitHub connector; all passed simple
   bare-delimiter and balanced `$$` source checks. These checks are
   deliberately NOT a PostgreSQL parser or a real migration.
3. Tightened both flag checks in the unapplied 19:00 and 19:50 settlement
   migrations: request and payout paid-state recording require explicit
   `pilot_mode_enabled=true` and `pilot_settlements_enabled=true`.
4. Tightened unapplied `20261014200000_lock_unverified_solana_confirmation.sql`
   to reject a previously confirmed/detected/expired/failed Solana
   request being reopened to pending, and to only permit
   `pending → failed/expired` manually. Aligned
   `src/lib/solana-pay.functions.ts`,
   `src/components/admin/SolanaTab.tsx` and
   `tests/security-contracts.test.mjs`.
5. **Deployment verification**: extended the already-gated Cloudflare
   pilot job in `.github/workflows/cct-ci.yml` with a required
   `CCT_PILOT_URL` repository variable; verify that it is an HTTPS
   `*.workers.dev` origin without auth/path/query/fragment; GET the
   actual `/api/health`, compare full `release` SHA to `github.sha`
   and fail otherwise. No production DNS change. Static regressions
   added in `tests/security-contracts.test.mjs`.
6. Updated `docs/ENVIRONMENT_SETUP.md` and
   `docs/GITHUB_DEPLOYMENT.md` to remove outdated hosting assumptions
   and describe exact pilot configuration. Updated the five canonical
   docs, this handoff and WORKLOG. No secrets were displayed or stored.

## Verified tests / CI status / deployment truth

- Verified all 32 migration sources for the two originally malformed
  quote patterns and pair parity; verified eight additional source
  assertions for Solana, settings and CI wiring, and separately
  confirmed strict pilot URL parsing and SHA compare exist in the
  workflow. No test runs were able to execute in hosted CI.
- Latest checked GitHub Actions run **#152**, `38793940112` on the
  pre-handoff SHA: **FAILED before starting, zero steps, empty runner
  name**. Guarded `deploy_pilot` correctly SKIPPED. Similar missing
  hosted-runner outcomes have occurred on every recent run; GitHub
  billing/runner policy root cause has **not been diagnosed**.
- Last passing CI build remains #79
  (`38623753226`) on prior SHA
  `f394dd788cec12b21d5c367b76c54482504f19c4`.
- Supabase verified again: 5 connected projects, **none** matches the
  CCT project URL configured in the private repository. No migration,
  backup, real database/RLS test, SQL reconciliation or authorized
  PSP/Solana devnet integration test was executed.
- Public `https://canadatoken.ca/` and `/api/health` could not be
  accessed through the external tool. No live release SHA, origin or
  successful public/Cloudflare deployment was verified.
- There are still **11** October financial migration files; no new
  migrations were created in this session. Source was corrected in
  migrations documented as **unapplied**. The two read-only database
  finance preflight scripts remain unexecuted.

## Current blockers and next action exactly

1. GitHub account owner: resolve failed hosted runner allocation
   (Actions entitlement/budget, billing, repository permissions or
   platform support). Then run the latest `main` Actions workflow
   and require success for:
   `node --test tests/security-contracts.test.mjs tests/sql-migration-syntax.test.mjs`,
   `bun test tests/payment-signature.test.ts`, and
   `bun run build`. Do NOT call #152 a code/test failure.
2. Finance/DB owner: make the **existing correct CCT Supabase project**
   accessible; do not create a billable project. Prove project ID,
   take backup, inspect migration history, reconcile historic
   settlement/ledger duplicates, apply 11 SQL migrations in order.
   Run both read-only finance/ledger scripts and actual authenticated,
   anonymous, replay, concurrent-limit and refund tests.
3. Complete PSP-native verified webhook, actual bound MFA,
   trustworthy devnet transaction verifier, TAKATAK entitlement
   integration and legal/FINTRAC/sanctions/merchant payout approvals.
   No public/mainnet/cashout or automatic deposit credit.
4. Only with these approvals, configure scoped Cloudflare secrets,
   environment `cct-pilot`, both existing approval variables, and
   the verified `CCT_PILOT_URL`. The new action will verify the
   exact deployment SHA on the isolated Worker after publish.
   Also test TLS, signed-in flows, ledger invariants and record
   the live deployment ID before routing any public domain.
5. Update the five canonical documents and the worklog with proven
   outcomes. No autonomous scheduler or new-session orchestrator
   was created, and no future execution was promised.

---

# Current CCT handoff — 2026-10-15

**Repository:** `takatakca/cuban-coin-cad` (private) | **branch:** `main`.
**HEAD before this handoff commit:** `1c90c4330fde05d4b1e8b3e43158d80c29d3f1d2`.
Read current `main` SHA again after the handoff/worklog commits. No open
PRs/issues found at session start. The existing project was preserved.

## Last completed engineering work — pushed to main

1. Repaired a **blocking PL/pgSQL syntax error** in the previously unapplied
   `supabase/migrations/20261014190000_harden_settlement_reservations.sql`:
   `admin_review_settlement` contained invalid `AS $` / `$;`
   delimiters; now uses paired `$$` correctly.
2. Created `tests/sql-migration-syntax.test.mjs`, which checks malformed
   bare dollar quotes and unbalanced `$$` tokens in all migrations.
   Hooked it into `.github/workflows/cct-ci.yml` alongside the existing
   source security tests and Bun cryptographic tests.
3. Tightened the **same unapplied 19:00 migration**: new settlement
   requests require explicit `pilot_mode_enabled=true` **AND**
   `pilot_settlements_enabled=true`; no implicit bypass when the pilot
   is turned off.
4. Tightened the **same unapplied 19:50 migration**:
   `admin_mark_settlement_paid` also requires both existing platform
   flags before recording an external payout (including older approved
   settlement requests).
5. Updated the **same unapplied 20:00 Solana migration** to redefine
   `admin_mark_solana_payment`: admin may only mark truly pending
   requests `failed` or `expired`, never reset prior terminal/detected
   state to `pending`. Updated
   `src/lib/solana-pay.functions.ts` validator and
   `src/components/admin/SolanaTab.tsx` to match.
6. Expanded `tests/security-contracts.test.mjs` to cover both pilot
   flags and Solana terminal-state restrictions. Updated
   `docs/PROJECT_STATUS.md`, `docs/TASK_QUEUE.md`,
   `docs/DEPLOYMENT.md`, `docs/DECISIONS.md`, this file and
   `WORKLOG.md`.

## Verification actually executed

- Retrieved tree and individually scanned **32** repository SQL migration
  files via GitHub connector: no malformed bare `AS $` / `$;` lines,
  and each file has an even number of literal `$$` markers. This
  is source-level delimiter lint, **not full SQL parsing or execution**.
- Inspected the fixed settlement function after pushing; valid opener
  and closer confirmed. Conducted eight independent source checks of
  pilot gating, Solana status, CI test wiring and SQL quotes: all passed.
- Reviewed GitHub Actions run #140 (`38793207482`) for the pre-handoff
  code: failed before any steps started, `runner_name=""` and zero
  steps, deploy_pilot skipped. **Current code has NOT passed CI build**.
  The last full green Actions run remains #79 (`38623753226`) on a
  prior SHA from 2026-10-14. Do not mistake hosted-runner absence for a
  failed compiler/test assertion or rerun identical failures repeatedly.
- Rechecked live connected Supabase scope: five projects visible;
  repository CCT Supabase project ref matches **none**. No database
  transaction, backup, migration or runtime test was performed.
- Attempted to inspect `https://canadatoken.ca/` and its
  `/api/health`: not accessible through available external lookup.
  No origin, TLS/domain deployment proof or live release SHA acquired.

## Current task / actual deployment state / blockers

**Source changed and pushed; no verified production/pilot deployment.**
The **11** existing October financial migrations are unapplied, including
the corrected settlement and Solana logic. Signed native PSP adapter,
authoritative TAKATAK identity entitlement, regulatory/FINTRAC/PSP and
Canada–Cuba sanctions clearance remain unverified.
Mainnet, public trading, cashout and unverified Solana payment confirmation
must not be activated. No service-role keys, signing secrets or access
tokens were copied into GitHub documentation.

**External access needed:** GitHub account owner must restore Actions
runner execution (billing/plan/quotas/ruleset checks; root cause not
confirmed). Project owner must authorize the exact CCT Supabase project
without creating a new paid project or using another TAKATAK database.
Cloudflare pilot deploy requires separate permission, verified config,
explicit flags and compliance approval.

## Next exact actions

1. Fetch fresh `main` SHA and latest Actions jobs; after the owner fixes
   runner allocation, verify `node --test tests/security-contracts.test.mjs
   tests/sql-migration-syntax.test.mjs`, `bun test
   tests/payment-signature.test.ts`, and `bun run build` on that SHA.
2. Inspect/backup the **correct** CCT database, prove historical audit
   invariants, reconcile duplicate credits and paid settlements, apply
   the 11 timestamped migrations in order (do not modify other products).
3. Run both read-only SQL acceptance scripts against the migrated CCT
   project and real anon/authenticated RPC negative tests, competing
   conversion/settlement requests, and signed webhook replay checks.
4. Integrate/verify native PSP adapter, server-bound MFA/step-up, real
   devnet on-chain verifier and TAKATAK source entitlements, subject to
   proper contracts. Record legal/payment compliance approval.
5. Only then deploy an approved isolated pilot, compare actual
   `/api/health` full release SHA to GitHub, verify SSL and customer
   journeys; update all five canonical docs and the worklog. Do not
   claim complete until the runtime and finance approval gates pass.

---

# CCT agent handoff — latest 2026-10-14 source audit

**Repository:** `takatakca/cuban-coin-cad`, authorized publication branch `main`.
**Verified HEAD before this handoff edit:** `2c059487fb1e270e11e82fbc66e560325aa8f223`.
The handoff and final WORKLOG edits advance the commit; read the current
`main` SHA before making the next change.

## Last task completed / modified code

1. Fixed unapplied checkout migration
   `supabase/migrations/20261014183000_harden_marketplace_checkout.sql`:
   missing merchant wallet now aborts the entire transaction, preventing a
   customer debit without an offsetting merchant token journal credit.
2. Fixed unapplied conversion migration
   `supabase/migrations/20261014185000_harden_cct_conversion.sql`:
   transaction-scoped per-user advisory locking now serializes different
   idempotency keys before daily conversion limits and balances are read.
3. Fixed unapplied settlement migration
   `supabase/migrations/20261014190000_harden_settlement_reservations.sql`:
   Canadian bank-transfer cash-out is rejected; only authorized closed-loop
   `internal_credit` is eligible during the pilot.
4. Fixed unapplied financial provider migration
   `supabase/migrations/20261014184000_secure_payment_ingest_permissions.sql`:
   explicitly revoke the historic provider SELECT column grants
   (`id,provider_name,status,created_at,updated_at`) before granting
   only `provider_name,status`.
5. Updated `scripts/finance-release-preflight.sql` to detect unwanted
   older provider metadata ACLs. Updated
   `scripts/finance-ledger-reconciliation.sql` to fail when a buyer spend
   lacks exactly one equal, same-token merchant receipt or a merchant
   receipt lacks its matching debit. Updated
   `tests/security-contracts.test.mjs` with regression assertions.
6. Updated `docs/PROJECT_STATUS.md`, `docs/TASK_QUEUE.md`,
   `docs/DECISIONS.md`, `docs/DEPLOYMENT.md`,
   this `docs/AGENT_HANDOFF.md`, and `WORKLOG.md` to preserve this
   continuation. No prior released migration or live data was overwritten.

## Verification actually performed

- GitHub commits/branch and open PRs/issues read; no open PRs/issues at
  the start of this session.
- GitHub API retrieved the exact three SQL migration sources and checked
  six relevant properties (fail-closed missing seller wallet, ledger credit,
  serialized per-user conversion limit, cap calculation, CA no-cashout and
  pilot settlement off): **all six source-presence checks passed**.
  These are NOT live transaction tests.
- Source-contract assertions updated, but CI cannot execute. Workflow
  #121 (`38630022312`), at the pre-handoff HEAD, returned **failure**
  with `runner_name=""` and **zero job steps**. No test/build started.
  The last green Actions build is workflow #79
  (`38623753226`) at prior SHA `f394dd788cec12b21d5c367b76c54482504f19c4`.
- Rechecked connected Supabase project listing: 5 accessible projects;
  the CCT URL ref in repository config matches **none**.
- Public `canadatoken.ca` and `/api/health` were not accessible to the
  current external lookup, so live origin/deployed SHA remain unverified.
- GitHub Actions billing documentation was reviewed; account payment,
  allowance, runner availability or repository Actions policy may be
  involved. The exact billing cause has NOT been verified.

## Actual production / external blockers

**Code pushed to main; latest build unverified; no finance migrations
deployed or executed.** The eleven existing October 2026 security
migration files remain pending; the source changes above edit only
previously **unapplied** migration files. The CCT Supabase project must be
made accessible and identity verified before any schema write. No access
or credentials for a verified Cloudflare pilot or `canadatoken.ca`
deployment were established. FINTRAC/regulatory, PSP-native webhook
signature adapter, sanctions and TAKATAK entitlement contract remain
independent release gates. Do not activate cash-outs, public trading,
mainnet, automatic deposit confirmation, or manual Solana paid state.

## Currently in progress / exact next action

1. Owner of `takatakca` checks
   `https://github.com/settings/billing` (relevant billed account),
   payment method, Actions usage/budget and runner allocation. If necessary
   contact GitHub Support with run #121 and its no-runner evidence.
   Once corrected, run the existing `main` workflow and verify its
   `node --test`, `bun test` and `bun run build` steps.
2. Authorized finance admin finds/proves the CCT Supabase project identity,
   backs up data, compares migration history/schema, and reviews historical
   duplicate credits and merchant payouts.
3. Apply the eleven queued SQL migrations in order ONLY to that verified
   CCT database, run `scripts/finance-release-preflight.sql`,
   `scripts/finance-ledger-reconciliation.sql`, and JWT/anon negative
   tests including missing merchant wallet and different-key daily limit
   concurrency. Stop if any discrepancy exists.
4. Complete required strong auth/PSP/real Solana devnet verification,
   regulatory signoff and isolated pilot. Confirm actual Worker URL,
   `/api/health` full deployed SHA, SSL/DNS and end-to-end financial
   integrity before public rollout.
5. Update all five canonical docs and `WORKLOG.md` with actual outcomes.
   Do not claim asynchronous work or a future auto-resume without an
   externally configured, explicitly authorized orchestrator.

---

# Agent handoff — 2026-10-14 continuation (current authoritative state)

> This section supersedes older handoffs preserved below. Code work is
> committed directly to authorized GitHub `main`; it does not imply live
> deployment, SQL application or a scheduled background agent.

**Repository / branch:** `takatakca/cuban-coin-cad` / `main`
**Last verified HEAD before this handoff commit:** `cb58af4ae30bcc593debb875ba1ef8d7508e1cf8`
**No open PRs or issues** were found during this session.

## Last engineering tasks completed (all pushed)

1. `supabase/migrations/20261014194000_financial_client_write_boundary.sql`:
   stops browser financial order/ledger/wallet/deposit mutations;
   fixes SECURITY DEFINER `guard_bypass` checking owner `current_user`
   instead of the signed JWT caller; guards merchant country/status/risk;
   restricts Twilio `mark_phone_verified` to server service_role.
2. `supabase/migrations/20261014195000_debit_paid_merchant_settlements.sql`:
   uses the merchant held balance and owner wallet debit atomically when
   recording a verified external paid settlement; adds unique
   `related_settlement_id` journal link and aborts if historical paid
   settlements have no matching debit evidence.
3. `supabase/migrations/20261014200000_lock_unverified_solana_confirmation.sql`:
   revokes manual, unverified Solana confirmation and authenticated
   wallet-ownership marking; only service_role can call wallet verifier.
4. `src/lib/solana-pay.functions.ts`: refuses non-devnet network and
   disabled pilot flag, limits to active devnet mint and approved merchant;
   removes server function that marked payments paid by pasted signature.
   `src/lib/solana.functions.ts` now only records explicitly **pending**
   sync intents; it no longer fabricates on-chain signatures, explorer
   links or confirmed chain transactions.
   `src/components/admin/SolanaTab.tsx` removes manual confirm controls
   and labels pending sync accurately. These UI changes have NOT passed a
   fresh build because hosted runners are unavailable.
5. `scripts/finance-ledger-reconciliation.sql`: read-only PostgreSQL
   control for wallet balance/journal conservation, nonnegative consumer
   and merchant balances, refund debit-credit pairing, merchant reserves,
   customer credit provenance and duplicate buyer-debit detection.
   Expanded `scripts/finance-release-preflight.sql` to reject exposure
   of privileged finance/OTP/Solana RPCs, unbacked payout journal and
   direct browser order/ledger edits.
6. `tests/security-contracts.test.mjs`: expanded to **17** source-level
   regressions; `tests/payment-signature.test.ts` still contains 3
   executable HMAC/expiry/tampering tests. None of the latest changes
   were successfully built or executed in CI; the last green SHA predates
   this session's code.
7. Five canonical documents refreshed:
   `docs/PROJECT_STATUS.md`, `docs/TASK_QUEUE.md`,
   `docs/AGENT_HANDOFF.md`, `docs/DEPLOYMENT.md`,
   `docs/DECISIONS.md`, plus `docs/GITHUB_DEPLOYMENT.md`,
   `WORKLOG.md`.

## GitHub Actions verification and operational error

- Main at the start: `f394dd788cec12b21d5c367b76c54482504f19c4`.
- Run #79 (`38623753226`) on that exact SHA: **SUCCESS**, with
  security tests and TanStack Start build; guarded Cloudflare pilot SKIPPED.
- From runs #80 onward, GitHub Actions has reported workflow **failure
  before an executor started**. Direct inspection of run #104
  (`38628509306`) showed `runner_name=""`, **0 steps** and
  total ~2 seconds, including no compilation/test logs. Job logs could
  not be retrieved. Root cause unknown (Actions allowance/billing/policy,
  runner allocation or platform error). These are NOT demonstrated source
  test failures. Do not invent a green build on new SHA.
- New pushes still trigger the authorized existing Actions workflow;
  the guarded Cloudflare pilot job is SKIPPED.

## Actual deployment / required external access

- **GitHub main:** code pushed successfully, not production deployed.
- **CCT Supabase:** migration access unavailable. Project ref derived
  from the repository's public URL does NOT match any of the five
  connected Supabase projects. DO NOT touch other TAKATAK data/projects.
- **SQL:** all **11** October 14 finance/security migration files are
  committed but neither applied nor integration-tested. Legacy paid
  settlements require special accounting review before 19:50 migration.
- **Live pilot and public domain:** no verified Cloudflare release,
  no confirmed `canadatoken.ca/api/health` SHA, no DNS changes.
- **Payment flow:** PSP-native webhook adapter and contract not verified;
  no production cash transactions, mainnet, approved Cuba redemption or
  unverified Solana payment confirmation authorized.
- **Compliance:** FINTRAC/regulatory/PSP/sanctions legal approval and
  TAKATAK master source entitlement contract still necessary.
- **Secrets:** no key or credential values are stored in this handoff.

## Next exact action for next agent

1. GET `main` SHA, GitHub Actions latest job steps. Investigate absent
   runner (Actions allowance/billing/policy) and restore a **green full
   run of the current SHA** with 17+3 tests and build. Do not repeatedly
   rerun identical infrastructure-failed jobs without a correction.
2. Verify owner and permissions of the actual CCT Supabase project.
   Back up, inspect previous migration state, outstanding duplicate
   refunds/credits/external payouts and reconcile ledger before any SQL.
3. Apply 11 queued timestamped migrations on ONLY the verified CCT DB,
   then run both read-only SQL tests, JWT/anon/adversarial negative tests,
   and devnet replay/payment/signed OTP verification integration checks.
4. Implement a real trusted devnet chain transaction verifier, replacing
   disabled manual confirmation only after it validates network,
   mint, amount, recipient, reference, commitment and idempotence.
5. Validate approved deployment environment, runtime secret scope, PSP
   compliance/finance approval, and guarded Cloudflare pilot. Confirm
   exact SHA returned from the live `/api/health` and financial database
   before any public domain routing.

The older handoff remains below as audit history; never copy its older
commit SHA or completed-state claim without checking current GitHub.

---

# Current agent handoff — 2026-10-14 (newest, authoritative)

> This section supersedes the historical handoff notes below. Always inspect
> the real `main` HEAD and GitHub Actions at resume time. No autonomous
> background worker was installed or claimed.

## Repository / last pushed SHA
- Repository: `takatakca/cuban-coin-cad`; branch `main`.
- Last verified Git SHA **before this handoff update**: `c1f7506259b822ce8ee207227c6a38938ba0e2b5`.
  This handoff edit and final worklog commit necessarily advance `main`.
- Open PRs and issues at the start of the session: none.
- GitHub Actions run `38615741985`: build/security tests PASS on previous HEAD.
- GitHub Actions run `38623291950` (#70): **13 source security checks,
  3 executable HMAC tests and TanStack Start build all PASS**; guarded
  Cloudflare pilot job SKIPPED. Newer documentation commits must be
  checked independently.

## Latest task completed — pushed to main
1. `supabase/migrations/20261014192000_harden_refund_request_idempotency.sql`:
   lock paid order in refund-request RPC, validate original ledger token,
   prevent duplicate active refunds using partial unique index. Historic
   duplicates cause migration failure rather than deleting evidence.
2. `scripts/finance-release-preflight.sql`: **read-only** live Postgres
   acceptance that fails on incorrect privileged RPC grants, payment
   configuration leakage, customer refund write access, replay/duplicate
   indexes, quote trigger, financial settings or duplicate event/credits.
   It has NOT run on the CCT database.
3. `src/lib/payment-signature.ts`: isolated HMAC verification and 5-minute
   timestamp bound; `src/routes/api/webhooks/payments.$provider.ts` uses
   the new module and safely acknowledges the same previously ingested
   event ID without allowing changed amount/reference to re-credit funds.
   `tests/payment-signature.test.ts` has 3 real WebCrypto tests.
4. `src/routes/api/health.ts`: public minimal GET /api/health liveness
   and release SHA, returns **not_checked** for DB/PSP. The CI pipeline
   stamps `VITE_CCT_RELEASE_SHA` from GitHub SHA for both normal build
   and gated Cloudflare pilot builds.
5. `tests/security-contracts.test.mjs`: now 13 static source contract
   regressions, plus Bun 3 runtime cryptographic tests. CI temporarily
   failed in runs #63/#64 because of an escaped test regex; the regex
   was fixed in commit `61674a377f4c54559883a05e2ce901e2daa8249e`.
   Runs #65/#66/#67/#70 verified successful.
6. `AGENTS.md` and `docs/PROJECT_STATUS.md`, `docs/TASK_QUEUE.md`,
   `docs/DEPLOYMENT.md`, `docs/GITHUB_DEPLOYMENT.md`,
   `docs/DECISIONS.md`, this handoff and `WORKLOG.md` updated.

## Currently in progress / next exact action
1. Inspect latest `main` SHA and final GitHub Actions job. Confirm success
   of 13 static source checks, 3 cryptographic tests and build; if a job
   fails, read logs, fix and re-push without bypassing protections.
2. Authorized admin must make the existing CCT Supabase project visible
   to the connector. Repository `.env` contains a project URL, but its
   project ID is **not among the 5 projects visible** to the connected
   Supabase account. DO NOT apply migrations to any of those unrelated
   TAKATAK projects.
3. After verifying CCT identity, compare live SQL schema/migration history
   and take a backup. Apply **8** October 2026 finance security migrations
   in timestamp order (18:00, 18:10, 18:30, 18:40, 18:50, 19:00, 19:10,
   19:20). No migrations were applied by this agent. Investigate any
   historic duplicate-event/credit/refund/payout data before applying.
4. Run `psql "$CCT_DATABASE_URL" -X -v ON_ERROR_STOP=1
   -f scripts/finance-release-preflight.sql` on verified CCT DB only.
   Run RLS/JWT-negative role tests and concurrent finance ledger tests,
   confirm audit/refund/settlement accounting and no-go launch flags.
5. Confirm the target Cloudflare/MochaHost owner, runtime and domain.
   Obtain verified approval flags, deployment secrets and legal/PSP/sanctions
   clearances. Deploy gated isolated pilot only after approval, inspect
   `/api/health` on the actual Worker URL, compare exact full Git SHA,
   then perform end-to-end smoke tests. Production money flows remain OFF.
6. Continue safe source work on MFA step-up, native bank/PSP verification
   adapter and tenant-scoped TAKATAK identity once signed contracts exist.

## Verified actions / errors / deployment truth
- Verified GitHub API: read `AGENTS.md`, worklog/handoff, SQL migrations,
  risk function schema, current branch/history, Actions jobs and logs;
  updated files directly on authorized `main`, never forced a branch.
- CI executed `node --test tests/security-contracts.test.mjs`,
  `bun test tests/payment-signature.test.ts`, and `bun run build`
  successfully in Actions #70. Source-only/static tests do not verify
  actual database state; 3 runtime tests do exercise HMAC logic.
- Supabase project LIST succeeded, but the configured CCT project URL
  did not match any connected project. No authorized CCT SQL session,
  migration or backups were available.
- No Cloudflare pilot or public production deploy confirmed; guarded
  deploy was skipped, not successful. Live canadatoken.ca deployed SHA,
  DNS origin, PSP native adapter, FINTRAC/regulatory and Cuba settlement
  approval all remain unverified.
- No secrets stored in the handoff. Do not print Supabase publishable,
  service-role, payment HMAC, cloud API or Twilio tokens.

---

# Historical handoff — superseded by current section above


**Date:** 2026-10-14
**Repository:** `takatakca/cuban-coin-cad`
**Branch:** `main`
**Last verified GitHub commit before this handoff update:**
`37d9d45aa52a00ae7cd57360b5852215e8671746`
(the handoff's own commit is newer; always re-read
`refs/heads/main` before the next edit).
**Open PRs/issues during inspection:** none.

## Last finished engineering task

Hardened financial authorization in GitHub source:

- New migration `20261014183000_harden_marketplace_checkout.sql`:
  removes the legacy two-argument purchase overload, enforces KYC/risk,
  merchant country (CA→CCT, CU→CCPT), approved merchants, valid prices,
  self-payment restriction, wallet debit and merchant credit within one
  transaction.
- New migration `20261014184000_secure_payment_ingest_permissions.sql`:
  revoke PUBLIC/anon/authenticated EXECUTE on privileged
  `ingest_payment_webhook`; keep service_role only. Revoke broad SELECT
  on `payment_providers`, exposing only nonsecret name/status columns
  to the browser.
- Added `tests/security-contracts.test.mjs` and the corresponding CI
  financial-security regression step to `.github/workflows/cct-ci.yml`.
- New conversion migration `20261014185000_harden_cct_conversion.sql`
  guards KYC, trusted risk checks, same-key concurrent retries and active
  conversion settings. Seven source-regression checks now cover core financial
  boundaries. Migration is committed, NOT applied to the real database.
- New settlement migration `20261014190000_harden_settlement_reservations.sql`
  guards negative hold/release, overbooking, partial-approval rejection
  overcredit, paid-state replay and reused external payout references.
  This is committed but **not applied**. Financial ledger reconciliation
  remains an independent required task.
- New refund migration `20261014191000_harden_refund_accounting.sql`
  limits direct user/merchant refund writes and prevents unbacked credits
  after validating the original order/token and merchant liquidity.
  Ninth static security regression included; migration **not applied**.
- Kept previous October 2026 replay/quote migrations and signed server
  webhook handler intact.
- Created `docs/PROJECT_STATUS.md`, `docs/TASK_QUEUE.md`,
  `docs/DECISIONS.md`; updated `docs/DEPLOYMENT.md`, `AGENTS.md`
  and this canonical handoff.

## Currently in progress

Check latest GitHub Actions run on `main` and ensure the newly added
`node --test tests/security-contracts.test.mjs` step passes along with
the Bun production build. If failed, read that run's failed job logs and
repair code/tests; commit to `main` without force-push.

## Verification performed

- GitHub read of `refs/heads/main` established previous head
  `8ad81ba6b827f2648a5675f48020b333956675b5`.
- Read `AGENTS.md`, `.agent/CONTINUATION.md`, `WORKLOG.md`,
  `docs/DEPLOYMENT.md`, security/DB migration code and latest finance
  RPC implementations.
- GitHub search: no open PRs/issues.
- GitHub Actions initial build after previous session's work:
  run `38611174942` **success**.
- GitHub Actions build after checkout migration:
  run `38613558908` **success**.
- Security-source regression tests and build **passed** in Actions run
  `38613772616` for commit `c6aba5bcdce557a3afe319588095048ae8f68671`.
  Pilot deployment job was correctly **skipped**. Check the newest HEAD
  Actions run separately before claiming current build is verified.
- Supabase project SQL/migration management previously returned
  `You do not have permission to perform this action`; migration
  application could **not** be verified.
- A live HTTP fetch for `https://canadatoken.ca` in this session was
  inaccessible; it does not prove an up-to-date deployment.

## GitHub pushes and files changed

- `40764ca34e26960373fd2b35b4c0c7a0dd7c7320`:
  `supabase/migrations/20261014183000_harden_marketplace_checkout.sql`
- `446d0d7d51d88b98a9ee86828256c9e24ea321f8`:
  `supabase/migrations/20261014184000_secure_payment_ingest_permissions.sql`
- `af8a007f8e0c1273174f57abcaa4bac674a1f1a5`:
  `tests/security-contracts.test.mjs`
- `c6aba5bcdce557a3afe319588095048ae8f68671`:
  `.github/workflows/cct-ci.yml`
- `adda64f8b5d47fdf6dcdd59daa7d581aec9601e9`:
  `supabase/migrations/20261014185000_harden_cct_conversion.sql`
- `af725cb73f9e0fec3582f8ab9ac22c99d352fd40`:
  `tests/security-contracts.test.mjs` (7th regression test)
- `c39dea4b6954391de97689a358b6b093b95f940f`:
  `supabase/migrations/20261014190000_harden_settlement_reservations.sql`
- `c6d64e86ff0e99d03feae192e08b84eb41110e72`:
  same settlement migration hardened further against paid-state replay
- `02e3b9ddc9d3da899e8efd8bd87bce9d696ba39a`:
  `tests/security-contracts.test.mjs` (8th settlement regression test)
- `96c7da31415183e4bd5ad978738d4568fc0f34ca`:
  `supabase/migrations/20261014191000_harden_refund_accounting.sql`
- `b4c549309f6949eaaee144157d06d4fe4c87ecc4`:
  `tests/security-contracts.test.mjs` (9th refund regression test)
- Later documentation commits: `PROJECT_STATUS.md`,
  `TASK_QUEUE.md`, `DECISIONS.md`, `DEPLOYMENT.md`, `AGENTS.md`,
  and this handoff. Recheck current `main` SHA.

## Actual deployment status

**Code: pushed to GitHub main.**
**Off-server build:** security-regression + build successful for run
`38613772616`; newest HEAD run pending independent verification.
**Cloudflare pilot:** gating variables intentionally off / not confirmed
enabled; the deployment job has been skipped.
**Supabase migrations:** source files committed, **not applied or verified**.
**Production domain:** origin, deployed SHA and payment readiness unknown.
**Financial launch:** NOT APPROVED / NOT DEPLOYED.

Do not declare production ready, alter public DNS or switch on
`auto_confirm_matched_deposits`, `mainnet_enabled`,
`public_trading_enabled`, Canada cash-out or Cuba cash-out.

## Known issues and external access required

1. Authorized access to the correct Supabase project with permission to
   inspect schema, migration history, security advisors and apply vetted
   migrations. First inspect for duplicate ledger entries; preserve audit
   records. Apply the seven new migrations in timestamp order, then verify
   unauthenticated RPC/config denial and authenticated checkout edge cases.
2. Cloudflare account scope and GitHub environment `cct-pilot` secrets;
   both opt-in deployment approval variables and appropriate compliance
   reviewers. Never print signing keys or service-role secrets.
3. Independent verification of `canadatoken.ca` hosting/DNS/release SHA,
   without assuming a Lovable or MochaHost deploy.
4. Legal/FINTRAC/PSP sanctions clearance before facilitating live
   Canada–Cuba payments or token redemptions.
5. Verified TAKATAK master API source authorization/entitlement contract for
   a `cct` vertical; don't fabricate shared identity permissions.

## Exact next action for the next agent

1. GET GitHub `main` HEAD and newest Actions build run, inspect jobs/logs.
2. If security-contract tests fail, fix and commit directly to authorized
   `main` after checking other agent changes.
3. Then inspect refund/settlement and accounting race conditions and add tests
   without enabling real-money flows.
4. If authorized Supabase access becomes available, inspect migration
   history, validate backup, apply the seven queued finance migrations,
   and test RLS, replay rejection, quote tampering, CA/CU routing,
   elevated-risk rejection and settlement accounting.
5. Update `WORKLOG.md`, `docs/PROJECT_STATUS.md`,
   `docs/TASK_QUEUE.md`, and this handoff with actual outcomes.

This handoff is intentionally specific enough for another agent to resume
without recreating the repository or guessing launch readiness.
