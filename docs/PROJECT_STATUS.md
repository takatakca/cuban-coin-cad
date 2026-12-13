# FINAL — 2026-12-13 01:01 EST

**Source/docs: updated. Production: NOT 100% LIVE and not certifiable.**

Fresh recheck proves no newly authenticated Coolify/PostgreSQL CCT access: O-19 remains owner TODO in the current hosting file; the previous Coolify token is dead; no Coolify/SSH/Postgres host action is connected; browser context is unavailable; no CCT project exists among the five connected Supabase projects; and no real CCT_DATABASE_URL is present in tracked source. The holding page is still marked not published and the target Coolify static-sites app is shared without an isolated write path. The available public snapshot is stale and health/DNS probes are inaccessible, so no current HTTP status or deployed SHA is certified.

No backup, restore, production migration, live database test, deployment or DNS change was possible or attempted. Financial flows remain fail-closed. Identity cct, transaction-bound MFA, native PSP signature and legal/regulatory/sanctions evidence remain open.

Direct competitor analysis is already completed and retained for Katapulk and TropiPay in `docs/COMPETITOR_GAP_ANALYSIS.md`; it is not repeated.

No RESET, email, payment, OTP/code, signature or secret. `inntime.ca` and Délices d'Aden untouched.

---
# START revalidation — 2026-12-13 01:01 EST

At start of this tranche, the previous hard-blocker evidence has been reread and independently rechecked. No newly authenticated Coolify/PostgreSQL CCT access is visible: O-19 is still owner TODO, the old token is dead, no Coolify/SSH tool is connected, the browser extension lacks its originating context, no CCT project is present in the connected Supabase inventory, and no real `CCT_DATABASE_URL` exists in repo configuration. B-03 remains without an isolated write path. Fresh public LIVE state cannot be established from the stale root snapshot or inaccessible health/DNS endpoints. Competitor review is already documented for Katapulk and TropiPay.

---
# ADDENDUM CI — 2026-12-12

Le run #337 du commit docs-only `525c876…` a échoué deux fois **avant exécution** : tentative initiale et retry des failed jobs, chacun avec 0 step sur build et PostgreSQL et aucun log disponible (`BlobNotFound`). Le diff depuis le checkpoint vert `0ff3d3c…` ne touche que quatre fichiers de documentation. Le dernier résultat d'exécution valide reste Actions #336 SUCCESS. Ce défaut est classé **infrastructure GitHub Actions / allocation runner-logs**, pas échec du code ni du banc.

---
# FINAL successeur — 2026-12-12, tranche 16 h EST

**Source : VERTE. LIVE : NON CERTIFIÉ, hard blockers externes documentés.**

`0ff3d3c7a8c0457d5e31aaf757589a7e68b7cda0` a passé Actions #336 : build et banc PostgreSQL 16 complet SUCCESS; déploiement gated SKIPPED; aucune PR ouverte. La finalisation ne peut pas franchir sans fabrication les gates B-02/B-03/LIVE, identité `cct`, signature PSP native et preuves réglementaires. Tous les chemins financiers sensibles restent fail-closed. Les notes GitHub/Drive ont été réconciliées et les anciens états obsolètes (B-01/choix produit/sanctions absentes) ont été corrigés.

Aucun RESET, email, paiement, OTP/code, signature ou secret. `inntime.ca` et Délices d'Aden n'ont pas été touchés.

---
# État courant — 2026-12-12, tranche 16 h EST — Taktak / GPT-5.6 Sol

**Verdict : source/CI verte; 100 % LIVE non certifiable à cause de blocages externes d'accès et de preuves.**

- START de relève `1c0bd1b84b856fa1db6520517cc85cf425a26ed7` → Actions #335 **SUCCESS**.
- B-01 **résolu** (option A, Supabase-compatible sur Coolify/PostgreSQL) et produit **résolu** (CCT+CCPT fermé).
- B-02 **bloqué matériellement** : aucune action Coolify/SSH/PostgreSQL CCT authentifiée disponible; aucun `CCT_DATABASE_URL` réel; aucun projet CCT dans le compte Supabase connecté.
- B-03 **bloqué matériellement** : holding page présente en source; `static-sites` est partagé; aucune mutation authentifiée disponible. Publication aveugle interdite.
- Réseau public : `canadatoken.ca` et `/api/health` non accessibles depuis les canaux de cette tranche; runner sans résolution DNS. **Aucun SHA LIVE inventé.**
- TAKATAK `cct` : absent de la liste actuelle des scopes maîtres; donc pas d'autorité d'identité/MFA transactionnelle CCT activable ici.
- Transactions : quote server-bound, single-use et risk checks restent fail-closed. `step_up` n'est pas transformé en simple case à cocher.
- PSP : ingress canonique HMAC sécurisé existe; la signature native du fournisseur et le contrat réel n'existent pas dans les preuves disponibles.
- Conformité : aucune preuve signée/registrée retrouvée pour FINTRAC, Banque du Canada, conseil sanctions/Arrêté 1992 ou contrat PSP. Le code ne doit pas présenter ces gates comme clos.
- Aucun RESET, email, paiement, OTP/code, signature ou secret; `inntime.ca` et Délices d'Aden non touchés.

---
## État consolidé — 2026-12-12 (Taktak)

- Source utile consolidée en `main` via les PR d'intégration #10, #11, #12, #13 et #14, plus #3.
- B-01 : **résolu option A** (pile Supabase-compatible auto-hébergée sur Coolify/PostgreSQL).
- Produit : **CCT+CCPT fermé** est canonique pour ce dépôt; CUBA reste historique.
- Base LIVE : **non vérifiée/non migrée** faute d'accès Coolify/PostgreSQL CCT et de sauvegarde restaurable B-02.
- Page publique : holding page conforme fusionnée en source; publication sur `static-sites` non effectuée faute d'accès Coolify authentifié et parce que l'application est partagée.
- Paiements/mainnet : désactivés/fail-closed; aucun paiement réel, secret, OTP, signature ou preuve réglementaire n'a été inventé.
- Le compte Supabase connecté ne contient aucun projet CCT; ne pas utiliser un projet TAKATAK/FoodHub/ALKAO voisin comme substitut.

## État vérifié — 2026-12-09 (Taktak, Claude Opus 5.5)

- **Vérifié en direct le 2026-12-09 ≈ 09 h 10 HNE** : `main` `983de6e`, CI #271 verte. `canadatoken.ca` et `www` → **209.145.49.63 = vps2 Coolify** (fichier Drive d'hébergement) ; la page « FairTrade Crypto » trompeuse (prix, capitalisation, staking, `BUY NOW`) est **toujours en ligne**, `/api/health` 404. PR #3 (page d'attente) **non fusionnée** — remise à jour sur `main`. PR #2 (autre agent) en brouillon.
- Base CCT : projet Supabase `nndsraaxbmfqkcruxobl` absent du compte connecté (constat du 2026-12-06) ; aucun accès PostgreSQL Coolify ; aucune mutation.
- Ajout (branche `taktak/order-fulfillment-timeline-20261209`) : analyse concurrent **Katapulk** + suivi de livraison des commandes (migration non appliquée `20261209090000`, RPC propriétaire, frise client, contrôle commerçant, T10 + preuve négative). 40 migrations, banc local T1–T10 + preflight + réconciliation PASS.

## État LIVE — 2026-12-06 (Taktak)

- **Vérifié en direct le 2026-12-06 ≈ 13 h 15 HNE (Taktak)** : `canadatoken.ca` → 209.145.49.63 (nginx/1.27.5, serveur distinct du Coolify de Food Hub 31.220.96.134). `/` = HTTP 200 page « FairTrade Crypto » **hors dépôt**, avec prix/capitalisation/détenteurs/staking non vérifiés et bouton « BUY NOW ». `/api/health` = **404** : l'application CCT n'est **pas** déployée.
- Base : le projet Supabase CCT `nndsraaxbmfqkcruxobl` **n'apparaît pas** parmi les 5 projets du compte Supabase connecté (FESTI ICE, takatak-foodhub, TAKATAK STAGING, TAKATAK User Official Dashboard V1, ALKAO) → aucune vérification des migrations réellement appliquées possible ; aucune mutation.
- `main` `60512a7` : CI #265 verte. PR #1 fusionnée (`c4b69d0`, 2026-12-06 15 h 48 UTC).

## Post-merge status — 2026-12-06

- PR #1 merged to `main`: `c4b69d0358b8a3321fe27af65bd836b877cae246`. Main now contains 39 migrations, direct financial-write revocation, PostgreSQL 16 disposable harness, merchant fulfillment transparency, MCP marketplace fix and TropiPay gap review.
- Exact PR-head CI run #259 passed build, HMAC/security, all 39 migrations on disposable PostgreSQL 16, role tests T1–T9, read-only finance preflight, ledger reconciliation and non-disposable database refusal. Deployment job skipped. Main push CI run #260 is running at the time of this note.
- Merge is source-code completion only. No Coolify production database, provider, live payments, domain or deployment has been verified or changed. B-01/B-02 and financial/legal/identity/token scope gates remain open.


## Verified exact-SHA CI — 2026-12-06

- PR #1 branch SHA `8ea4deec9b636c073da19bef715729ee95021612`: GitHub Actions run #254 **success**. Verified build job (security/migration syntax checks, webhook HMAC tests, TanStack build) and PostgreSQL 16 disposable harness (all 39 migrations, role tests including T9, finance preflight and ledger reconciliation); negative test rejects non-disposable database. Deployment job remains skipped by design. This is CI evidence on a disposable database, **not** a Coolify production database migration or LIVE deployment.
- PR #1 remains draft/open and unmerged. `main` remains `7d5a9b18bbc3bdd4c9abbe6b8a0d2b2c1baaefb0`. No real database, provider, payment, mainnet or public domain was verified.

## Competitive improvement — 2026-12-06 (branch PR #1 only)

A single direct competitor was reviewed: TropiPay. Its public marketplace highlights merchant delivery minimums, service regions, delivery windows and fees. CCT now has a source implementation on the existing PostgreSQL migration branch: `merchant_fulfillment_profiles` stores minimum order, delivery fee, fulfillment modes, service regions and estimated timing; merchant owners maintain their own terms; public storefronts display terms only for approved merchants. Source migration `20261206100000_merchant_fulfillment_profiles.sql`, merchant dashboard/storefront, and security regression T9 added. **Not merged, not applied to a real database, not deployed.** Provider-backed gift cards/top-ups, order status timeline, payment request links and immutable FX receipts are recorded in TASK_QUEUE, not falsely claimed as delivered. See `docs/COMPETITOR_GAP_ANALYSIS.md`.

## Vérification du 6 décembre 2026 — GitHub + Drive

- GitHub : `main` = `7d5a9b18bbc3bdd4c9abbe6b8a0d2b2c1baaefb0`; PR #1 brouillon (`taktak/postgres-selfhosted-harness`). Les Actions #225 (main) et #227 (PR) sont vertes ; dans #227, build et banc PostgreSQL 16 réussis, **déploiement ignoré**.
- Drive : note quotidienne `2026-12-06.md` consultée : règle permanente du propriétaire « aucun achat, aucun envoi externe sans le oui de Matt par item, LIVE seulement, PostgreSQL sur Coolify, sans WordPress/MongoDB ». Ancien inventaire GitHub du 14 novembre dépassé par la PR actuelle.
- Vérification du site `https://canadatoken.ca/` et de `/api/health` : accès externe non concluants, aucun SHA LIVE vérifié. Le banc PostgreSQL jetable ne constitue **pas** un test de la base LIVE Coolify.
- Nouvelle garde de sécurité en PR #1 : aucun déploiement possible depuis un simple push ou une variable persistante. `deploy_pilot` = `false && ...` jusqu'à validation **de chaque publication** par Matt. Aucun achat, aucune migration sur base réelle, aucune émission de paiement ou envoi à un tiers.

B-01 (choix de la pile PostgreSQL/Coolify A/B), B-02 (service et sauvegarde restaurable) et les validations PSP/réglementaires demeurent bloquants. Aucune fusion ou bascule n'est autorisée par ce contrôle.

---

## Mise à jour — 2026-12-05, 23 h (Taktak, PR #1)

- `main` = `7d5a9b1`. **CI rétablie** : run #225 (`47603648607`) vert — tests de sécurité, HMAC et build ; pilote sauté (portes fermées). Le blocage « aucun runner » est levé.
- **Premier essai réel sur PostgreSQL** : les 38 migrations (dont les 17 financières en attente) s'appliquent sans erreur sur un PostgreSQL 16 vierge avec une couche de compatibilité minimale ; 8 tests adversariaux de rôles, le preflight et la réconciliation passent. Banc : `scripts/postgres-selfhosted/`, job CI `postgres_harness`. Voir `docs/POSTGRES_COOLIFY_MIGRATION.md`.
- **Faille trouvée et corrigée en source** (migration `20261205230000`, non appliquée) : écritures navigateur admin encore possibles sur `merchant_balances`, `payment_webhook_events` et suppression de `refunds`.
- **Bogue corrigé** : l'outil MCP `list_marketplace_listings` lisait une table inexistante.
- Toujours **non vérifié** : base réelle (Supabase `nndsraaxbmfqkcruxobl` ou Coolify), déploiement, PSP, légal, identité `cct`, MFA. Aucun déploiement, aucune base touchée.

## Continuation audit — 2026-12-05 (supersedes older infrastructure assumptions)

- Fresh repository HEAD: `1cae5d99ad4db10f9695048521b4de9fd4ecdbe9` (also listed in the 2026-12-04 Drive repository inventory).
- Open pull requests: none. Open issues: none. Latest workflow run visible to this audit: #218, failed before any job steps because GitHub assigned no runner; the Cloudflare pilot job was skipped. This is runner-allocation failure, not evidence of a compile/test failure.
- No production deployment, live database, provider webhook, payment, payout, Solana mainnet operation, or domain release was verified.
- **Current owner instruction:** backend database target is PostgreSQL self-hosted on Coolify; MongoDB is prohibited. Existing repository source still uses Supabase client/configuration and a Cloudflare Workers-oriented runtime. This is an unresolved architecture mismatch, not a completed migration. Do not apply Supabase migrations or deploy the current source to a different database/host by assumption. First inventory existing Coolify PostgreSQL service, confirm exact project/database, backup/restore path, network access and schema; then design and test a controlled migration from current Supabase-dependent code/migrations to that PostgreSQL target. No database was accessed or changed in this audit.
- Sixteen October 2026 financial/security migrations remain source-only/unapplied per the previous authoritative handoff. Provider-native signature verification, financial/regulatory approvals and TAKATAK `cct` identity authorization remain release gates.
- The repository-root `.env` was visible in the directory listing but was deliberately NOT opened. Never print or copy secrets. Existing Stripe keys remain untouched.

# Canada Coin Token — Project status

_Last audited: 2026-10-16 (GitHub main; live financial database and domain not verified)._

## Identity and boundaries

- Repository: `takatakca/cuban-coin-cad`; publication branch: `main`.
- Product: Canada Coin Token (CCT) and Cuba Coin Peso Token (CCPT), an
  **approved-merchant closed-loop** Canada↔Cuba credit platform, not a
  public token exchange or speculative investment product.
- Stack: React 19 / TanStack Start / Vite, Cloudflare Workers-oriented server,
  Supabase/PostgreSQL, Solana **devnet** support. GitHub is source of truth.
- TAKATAK master identity is a separate shared service; the CCT application
  must not bypass source-application registration or tenant entitlements.

## Source code inspected

Existing components include user registration, phone verification, KYC,
customer wallets, internal ledger, fiat deposit requests, checkout and order
history, merchant catalog/storefront, settlement requests, risk assessments,
compliance console, refunds/disputes, Solana devnet and QR payment flows.
Their end-to-end production behavior **has not been verified**.

Completed in GitHub on 2026-10-14:

- Strict signed canonical payment webhook gate; 5-minute replay timestamp
  window, active-provider check, no raw PSP webhook support without a
  native-signature-verifying adapter.
- CCT-for-Canada and CCPT-for-Cuba client checkout routing, insufficient
  balance/invalid price checks.
- SQL migrations for event/ledger replay uniqueness, trusted quote validation,
  privileged payment RPC execution restrictions, provider config secrecy, and
  server-side checkout merchant/KYC/risk enforcement, plus KYC/risk-gated
  conversion with serialized same-key retries; settlement reservation
  arithmetic safeguards, paid-state transition guards, and external payout
  reference uniqueness, plus server-side refund authorization and
  merchant-funds checks and concurrency-serialized customer refund requests.
- Fail-closed step-up risk UI; cryptographically random deposit references and
  conversion retry idempotency key.
- GitHub Actions off-server build, approval-gated Cloudflare pilot job (off by
  default), 13 automated financial source regressions and 3 executable HMAC
  signature/expiry/tamper tests.
- Original-order refund-request serialization and partial unique index.
- Read-only live database acceptance query at `scripts/finance-release-preflight.sql`.
- Minimal `/api/health` route stamped with the build SHA; database/PSP status
  deliberately remains `not_checked` unless independently verified.
- Ninth finance-security migration closes direct browser writes to orders,
  wallet balances, ledgers and pending deposits; restricts Twilio phone
  verification to service_role and fixes a SECURITY DEFINER guard-bypass bug.
- A second read-only financial audit at `scripts/finance-ledger-reconciliation.sql`
  checks stored wallet balances against ledger sums, paired refunds and held
  merchant settlement reserves. Both SQL scripts are committed, not executed.
- Deployment/handoff documentation preserved in GitHub.

## Verified facts vs outstanding checks

- GitHub push/write permission: **verified**.
- Last pre-session `main` Actions run #79 (`38623753226`): **success**.
- First new Actions runs #80–#83 **failed before any steps ran**: no hosted
  runner assigned, zero job steps, no usable log. Root cause unverified;
  could be Actions quota, billing, policy or runner availability, not a
  confirmed build/test failure. Latest code has no fresh green CI proof.
- CI run `38623007910` after HMAC modularization: **successful** financial
  tests, crypto verification and production build.
- CI run `38615741985` at prior main: **successful security suite and build**
  (nine then-existing tests); guarded Cloudflare pilot **skipped**.
- New source changes add refund request idempotency, the executable
  read-only finance acceptance script and SHA-stamped liveness endpoint;
  check newest CI execution after final GitHub commits.
- CI run `38611174942` at previous main: **successful build**.
- CI run `38613558908` after the checkout RPC migration: **successful build**.
- Security regression tests + build: GitHub Actions run `38613772616`
  **success** (step `Financial security regression checks` success,
  `Compile TanStack Start / Cloudflare Worker` success); gated pilot skipped.
  This verifies that commit's source, not live PostgreSQL permissions or
  a deployed production release.
- Connected Supabase organization lists other TAKATAK projects but no
  confirmed CCT project. Prior CCT project-level management attempts returned
  **permission denied**. SQL migrations are **committed, not deployed**.
- Payment vendor integration, native webhook adapter and merchant payouts:
  **not approved / not verified**.
- Public domain `canadatoken.ca`: origin and deployed Git SHA **unverified**.
- Cloudflare pilot: deliberately skipped unless both approval variables
  are enabled and credentials configured.
- Production mainnet, public trading and automated Cuba cash-out: **disabled
  as release policy; live database toggle state not independently verified**.
- Legal FINTRAC/MSB/PSP, Canada–Cuba sanctions and qualified counsel sign-off:
  **required before real-money operations**.

## Completion assessment

**Development continuing; not 100% complete, not production deployed.**
Detailed prioritized work lives in `docs/TASK_QUEUE.md`; the exact resume
point lives in `docs/AGENT_HANDOFF.md`. Do not advertise simulated or
unverified balances/availability as live facts.

---

## Continuation audit (14 October 2026, after Actions #79)

**Code pushed, DB not migrated, production not deployed.** Additional source changes:

- `20261014194000_financial_client_write_boundary.sql`: repairs the
  SECURITY DEFINER guard bypass, prevents client mutation of financial
  orders, deposit status, wallets and ledger, and makes Twilio's privileged
  phone verification service-only.
- `20261014195000_debit_paid_merchant_settlements.sql`: requires an exact
  merchant-wallet debit and unique journal event when an external settlement
  is recorded paid; blocks deployment until any historic missing payout debit
  is reconciled.
- `20261014200000_lock_unverified_solana_confirmation.sql` plus Solana
  frontend/backend: devnet-only; manually entered signatures cannot be
  presented as verified payments; wallet verification is service-only;
  administrative sync records are explicitly pending, not fake on-chain tx.
- Read-only `scripts/finance-ledger-reconciliation.sql`: verifies wallet
  balance/journal conservation, negative balances, paired refund events,
  provenance and sufficient held merchant payout reserves.
- Additional source-security contract assertions in
  `tests/security-contracts.test.mjs` (latest suite requires a new CI run).

GitHub Actions #79 passed all 13 prior static checks, 3 real HMAC tests
and production build. Every sampled subsequent run #80–#98 failed before
job steps began, with no runner assigned and no usable logs; **current HEAD
is not CI-verified**. Diagnose Actions runner/billing/policy rather than
claiming a source test failure or green build. Connected Supabase projects
still do not match the CCT project URL. None of these new SQL migrations
or reconciliation commands have run against the actual financial database.

---

## Source audit continuation — 2026-10-14

Additional fixes pushed to `main` after the previous handoff, against the
**unapplied** October finance migration sources:

- Checkout must fail atomically if the merchant owner has no wallet; it
  cannot debit the buyer while skipping the seller's journal credit.
- Conversion takes a transaction-scoped **per-user** advisory lock before
  calculating the daily limit. Earlier per-(user,key) locking alone could
  allow differently keyed requests to exceed the user's daily maximum.
- Canadian merchant settlement requests now allow only closed-loop
  `internal_credit`, never a `bank_transfer` cash-out.
- Provider configuration migration revokes previously granted column ACLs
  (including `id`, `created_at` and `updated_at`) before restoring only
  `provider_name` and `status`.
- Read-only ledger reconciliation checks that every internal buyer debit is
  matched by exactly one same-token, equal-value merchant ledger credit.
- Regression checks and read-only release preflight were updated accordingly.

The current GitHub Actions environment remains blocked **before job
execution**: run #117 (`38629867221`) has zero steps and no runner
assigned. The last verified green Actions build remains #79, on the
earlier SHA `f394dd788cec12b21d5c367b76c54482504f19c4`. These latest
changes have source-level checks through the connected GitHub API but
**have not passed a fresh CI build or live PostgreSQL integration tests**.

No change to production deployment status, real-money acceptance, Solana
confirmation gates or the requirement for verified CCT Supabase access.

---

## Continued source audit — 2026-10-15

- Fixed a hard SQL syntax failure in the unapplied 19:00 settlement migration:
  the PL/pgSQL `admin_review_settlement` body had invalid `AS $`/`$;`
  delimiters. Both now use `$$`.
- Added `tests/sql-migration-syntax.test.mjs` to the CI workflow; verified
  all 32 SQL migration sources for bare dollar-quote errors and balanced
  `$$` tokens via GitHub repository reads (not an actual database migration).
- Strengthened the settlement pilot gate: both `pilot_mode_enabled`
  and `pilot_settlements_enabled` must explicitly be true for new
  requests and the administrative recording of paid settlements.
- Hardened legacy admin Solana request status changes: no transition from
  confirmed, detected, failed or expired back to pending. Admin UI and
  server input now permit only pending requests to be marked failed/expired.
- GitHub Actions last observed run `38793027648` (#136) failed before
  any test/build step, with no assigned runner. No fresh passing build.
- Deployment/DB state **unchanged**: 11 migrations unapplied on an
  unverified/inaccessible CCT-specific Supabase database; no Cloudflare
  pilot; real-money activation and network payment confirmation blocked.

---

## Pilot release verification continuation (2026-10-15)

The gated Cloudflare-only deployment workflow now requires a
`CCT_PILOT_URL` variable, strictly validates the HTTPS
`*.workers.dev` **origin** (no user info, path, query or fragment),
retrieves `/api/health` after publishing, and fails the deployment job
unless the returned service, liveness, and full `release` SHA match
the executing GitHub commit. It explicitly checks that financial
database status remains `not_checked`; HTTP liveness is not proof
of financial readiness.

The source contract suite was expanded accordingly. This post-deployment
check has **not executed**: GitHub Actions runner allocation remains
broken and the Cloudflare job has not been authorized/launched.
No public DNS or production Worker was changed.

---

## Security continuation — 2026-10-15: trusted fraud reporting and OTP identity binding

A new **twelfth October finance/security migration** was committed:
`supabase/migrations/20261015200000_secure_fraud_and_notification_rpcs.sql`.

The original SECURITY DEFINER `record_fraud_event` accepted an arbitrary
user ID and had no explicit revoke of default PUBLIC EXECUTE; an untrusted
caller could forge severe fraud events and downstream compliance flags for
other accounts. The migration revokes anonymous/authenticated access and
allows only trusted service-role/owner procedures. It also restricts
`create_notification` to signed-in self-notices (the limited existing
"Transfer instructions ready" info type), authorized admins and trusted
service role; no arbitrary cross-user or fake paid/credit success notices.

`src/lib/twilio.functions.ts` now requires a successfully logged OTP send
for the **same authenticated user and E.164 phone** within the last ten
minutes before checking a submitted code. Audit/database query errors
fail closed, and at most five failed verification attempts in the ten-minute
window are allowed before further attempts are blocked. The audit recording
helper now surfaces SQL write errors. This is **phone verification**, not
a substitute for transaction-specific step-up/MFA.

The source regression suite and `scripts/finance-release-preflight.sql`
were expanded for the new privilege gates. These changes are **not live**:
the authorized CCT Supabase project is still not accessible and GitHub
Actions jobs are failing before receiving an executor. They have not
received a successful CI build or a database negative-test run.

---

## 2026-10-15 — Solana wallet ownership authority and nonce replay hardening

A further migration, `20261015201000_solana_wallet_nonce_binding.sql`,
was committed. There are now **13 October finance/security migrations**
(**34 SQL migrations overall**), and none of the October security rollout
has been verified in the actual CCT database.

The original wallet-link RLS let authenticated owners INSERT/UPDATE their
own `solana_wallet_links` rows without column-level restrictions, so an
untrusted browser could have attempted to submit `verified=true` directly.
The new migration removes browser write rights, preserves the existing
trusted nonce issuance RPC, and retires the nonce-unbound wallet verifier.

The new service-role-only `mark_solana_wallet_verified(uuid,text,text)`
requires the EXACT previously signed nonce, nonexpired issuance, and
consumes it atomically. The server checks nonce age and Ed25519 key/signature
byte lengths before invoking the new RPC. Database preflight, regression
tests, and docs reflect this trust boundary. Source presence checks passed;
**no live Supabase/JWT verification or complete build has run.**

GitHub Actions run #169 (`38799485803`) still had zero job steps and
no assigned runner; Cloudflare pilot was skipped. Code pushed does NOT mean
financial safeguards are active. The dedicated transaction-bound MFA,
PSP adapter and ledger/runtime acceptance remain separate blockers.

---

## 2026-10-15 financial paid-state audit — pending external evidence

Two legacy financial admin RPCs could mark a payment as *paid* without a
bank or PSP provider verification. Their actions were disabled in source
and the admin UI while the financial release remains unauthorized:

- `20261015202000_disable_unverified_external_settlement_paid.sql`:
  removes PUBLIC, anon, authenticated **and service_role** access to
  `admin_mark_settlement_paid(uuid,text,text)`. A typed reference plus
  an admin role is not bank settlement evidence. The payout journal code
  and historical records are retained, not deleted.
- `20261015203000_disable_unverified_manual_deposit_credit.sql`:
  similarly closes `confirm_deposit(uuid)` which credited wallet balances
  using only an admin click. It redefines
  `admin_set_deposit_recon` to allow safe `needs_review`, `rejected`
  and bank-reference notes without any manual `confirmed`/ `matched`
  state. It also fixes the bank-reference-only NULL-title notification
  bug and lets rejected deposit status change inside the guarded admin
  SQL RPC instead of a now-forbidden browser UPDATE.

The "Mark paid" and deposit "Confirm" buttons were removed from
`src/components/admin/SettlementsTab.tsx` and `src/routes/admin.tsx`.
UI text explicitly warns that external settlement has not been verified.
`scripts/finance-release-preflight.sql` and security source tests
require both unsafe RPCs to be uncallable from API roles.

The repo now contains **36 SQL migration files**, including **15 pending
October financial/security migrations**. This source change does NOT
constitute deployed protection. No verified CCT database is accessible,
no native provider settlement/credit adapter is approved, and GitHub
Actions continues to fail before building. Public release remains NO-GO.

---

### Manual webhook event matching gate — 2026-10-15

The same unapplied `20261015203000_disable_unverified_manual_deposit_credit.sql`
now also revokes `admin_match_webhook_event(uuid,uuid)` from PUBLIC,
anon, authenticated, **and service_role**. The old RPC allowed any admin
to associate arbitrary event/deposit IDs as processed/matched without
checking reference, amount or sender identity. The `Match` button
and handler were removed from `src/routes/admin.tsx`, replacing them
with a truthful "Needs verified provider evidence" label. No existing
audit/payment records were deleted or changed in production.

Current source includes **25** financial security contract tests, two
SQL syntax tests and three HMAC tests. Eleven targeted source-presence
checks for the payout/deposit/manual-match protections were successful.
There is still **no green current-SHA GitHub Actions build** and no CCT
database access. The **15** October migrations remain unapplied.

---

## 2026-10-16 — Database privilege boundary: custom GUC is not authority

Auditing the historic August/October merchant/profile SQL found that
`public.guard_bypass()` still accepted
`current_setting('app.guard_bypass') = 'on'` on authenticated requests.
A client-settable transaction-local custom database setting is not an
authenticated administrator role. The old merchant wallet RPC also
explicitly toggled that setting.

Added **unapplied** migration
`20261016150000_remove_untrusted_guard_guc.sql` which:

- Grants protected-field guard bypass only for a verified service-role
  request or a signed-in administrator recognized by `public.has_role`.
  Merely setting `app.guard_bypass` can no longer override jurisdiction,
  merchant approval, risk, phone-verification or owner-protected fields.
- Updates `guard_merchant_admin_fields` so ordinary owners can still
  change their Solana destination while the previous verification is
  cleared atomically when the address changes; all other protected fields
  stay unchanged.
- Replaces `merchant_set_solana_wallet` without a GUC toggle and with
  owner and address-shape checks. Address selection alone never verifies
  key ownership.
- Adds a source regression and DB preflight assertions that catch
  `current_setting`/`set_config` bypass code and illegal EXECUTE grants.

The repository now has **37 SQL migration files** in total,
including **16 pending October security migrations**. Source inspections
were performed; no SQL/JWT tests were executed against the inaccessible
CCT-specific Supabase project and no current-SHA build passed.
