# FINAL recheck — 2026-12-13 01:01 EST

| Gate | Fresh result | Exact next action |
| --- | --- | --- |
| B-02 Coolify/PostgreSQL CCT | **HARD BLOCKED**: O-19 owner TODO; old token dead; no Coolify/SSH/PG tool; browser origin unavailable; no CCT project; no runtime DB URL | Authenticated Coolify access + verified CCT DB connection, then backup/restore test |
| Backup/restore/migrations | **NOT RUN**: no verified production DB target | Real backup → disposable restore → ordered migrations + PostgreSQL acceptance |
| B-03 holding page | **HARD BLOCKED**: page ready/not published; shared `static-sites`; no isolated write path | Inspect routing and publish only `canadatoken.ca` once authorized |
| LIVE HTTP/health/SHA | **UNVERIFIED**: current root fetch stale; `/api/health` and DNS query inaccessible | Fresh HTTPS + health + exact release SHA |
| TAKATAK `cct` / MFA | **BLOCKED**: `MASTER_API_SCOPES` remains `1lv,on2go,foodhub`; no CCT identity evidence | Authorized cct scope/client + quote-bound step-up MFA |
| PSP native signature | **BLOCKED**: no native provider contract/adapter evidence | Actual provider agreement + native signature adapter/tests |
| FINTRAC/BdC/sanctions | **BLOCKED**: Drive searches returned no signed approvals/list/legal opinion | Real registration/qualification, counsel opinion and official list |
| Competitor analysis | **DONE**: Katapulk + TropiPay in `docs/COMPETITOR_GAP_ANALYSIS.md` | No duplicate work; retain identified roadmap gaps |

---
# START revalidation — 2026-12-13 01:01 EST

| Gate | Fresh evidence | Current decision |
| --- | --- | --- |
| B-02 Coolify/PostgreSQL | O-19 still OWNER TO DO in hosting MAIN FILE; old Coolify token rotated; no Coolify/SSH/PG connector; Browser origin missing; no CCT project among 5 connected Supabase projects; no real CCT_DATABASE_URL | **RECHECK IN PROGRESS; currently no authenticated access** |
| B-03 canadatoken.ca | Holding page README says not published; static-sites is shared; no isolated write path | **RECHECK IN PROGRESS; no safe publish path** |
| Public LIVE proof | Root snapshot stale by 5 months; `/api/health` and DNS query inaccessible | **No fresh HTTP/health/SHA proof** |
| Competitor analysis | `docs/COMPETITOR_GAP_ANALYSIS.md` contains Katapulk and TropiPay reviews | **Already done; no duplicate analysis** |

---
# ADDENDUM — gate infrastructure GitHub Actions

| Gate | État | Action |
| --- | --- | --- |
| GitHub Actions runner/logs | **HARD EXTERNAL BLOCKER** : #337 tentative 1 + retry = build/PG failure avec 0 step et logs BlobNotFound | Ne pas modifier le code pour un test qui n'a jamais démarré; reprendre CI quand un runner est alloué. Dernier checkpoint exécuté #336 SUCCESS. |

---
# FINAL de tranche — portes restant réellement ouvertes

| Gate | Verdict final de cette tranche | Reprise exacte |
| --- | --- | --- |
| B-02 PostgreSQL/backup | **HARD EXTERNAL BLOCKER** — aucun accès PG/Coolify authentifié | backup réel → restore jetable → banc/migrations |
| B-03 holding LIVE | **HARD EXTERNAL BLOCKER** — app partagée, aucun write path | publication/routage isolé à `canadatoken.ca` |
| Preuve LIVE | **NON PROUVÉE** — domaine/health inaccessibles, DNS runner non résolu | HTTP 200 + `/api/health` + SHA exact |
| Identité TAKATAK `cct` | **ABSENTE** du scope maître courant | autoriser réellement `cct`, config runtime, tests |
| MFA transactionnelle | **FAIL-CLOSED / facteur absent** | défi lié au quote après autorité `cct` |
| PSP natif | **ABSENT** | contrat réel + vérification signature native + tests |
| FINTRAC/BdC/sanctions | **PREUVES EXTERNES ABSENTES** | qualification/inscription/avis/liste officielle réels |

Tout le reste de cette tranche est fermé côté source/CI; aucune PR n'est ouverte.

---
# File d'attente prioritaire — checkpoint 2026-12-12, tranche 16 h EST

| Priorité | Gate | État vérifié maintenant | Action exacte |
| --- | --- | --- | --- |
| P0 | B-02 PostgreSQL Coolify + backup restaurable | **HARD BLOCKER** : aucun accès/action Coolify/SSH/PG CCT authentifié; aucun URL réel dans le dépôt; projet Supabase CCT absent du compte connecté | Dès accès: backup réel, restore jetable, puis banc/migrations |
| P0 | B-03 publication `canadatoken.ca` | Source holding page fusionnée; app `static-sites` partagée; **aucun write path authentifié** | Publier/routage **isolé au seul domaine**; ne pas écraser l'app partagée |
| P0 | Preuve LIVE | `canadatoken.ca` + `/api/health` non accessibles depuis canaux disponibles; DNS non résolu côté runner | Après publication: HTTP 200 + health + SHA exact |
| P0 | Identité TAKATAK `cct` | **ABSENT** de `MASTER_API_SCOPES` (`1lv`,`on2go`,`foodhub`) | Travail dans la gouvernance/TAKATAK, puis config du secret côté runtime; ne pas inventer ici |
| P0 | MFA liée au devis | **FAIL-CLOSED** mais facteur maître absent | Après `cct`: défi usage unique lié au quote/user/montant/expiry, tests rejeu/concurrence |
| P0 | PSP signature native | Canonical HMAC CCT présent; **adaptateur natif/contrat PSP absent** | Contrat/format de signature fournisseur réel, puis adaptateur + tests réels |
| P0 | FINTRAC / Banque du Canada / sanctions | **Preuves externes signées absentes** dans Drive/GitHub | Obtenir qualification/inscription/avis réel; charger une liste officielle seulement ensuite |
| P1 | Sanctions source | Migration + T12 fusionnés, réglage désactivé par défaut | Activer seulement après liste officielle + avis juridique, puis prouver sur LIVE |

B-01 et le choix produit ne sont plus des gates ouverts : **option A** et **CCT+CCPT fermé** sont actés dans les décisions du dépôt.

---
## Mise à jour autorité/LIVE — 2026-12-12 (Taktak)

| Priorité | Tâche | État vérifié | Prochaine action |
| --- | --- | --- | --- |
| P0 | B-01 architecture | **RÉSOLU : option A** — pile compatible Supabase auto-hébergée sur Coolify/PostgreSQL | Provisionner/identifier le service réel dès qu'un accès Coolify déjà autorisé est disponible |
| P0 | B-02 base + sauvegarde | **BLOQUÉ ACCÈS/SECRET** : aucun connecteur Coolify ni identifiant PostgreSQL utilisable dans cette session | Matt saisit/fournit le secret si nécessaire ; Taktak exécute ensuite backup→restore jetable→migration |
| P0 | B-03 page publique | Source holding page **fusionnée** via PR #3 ; déploiement LIVE non effectué | Application Coolify `static-sites` `g3v2a2r0xohtcpsdnmkjk4ip` identifiée, mais aucun chemin d'écriture Coolify/jeton O-19 disponible ici ; ne pas écraser le service partagé à l'aveugle |
| P0 | Portée produit | **RÉSOLU : CCT+CCPT fermé** ; CUBA historique seulement | Conserver mainnet/liquidité/public trading/cash-out désactivés |
| P0 | Source consolidée | `main` après PR #3/#10/#11/#12/#13 ; CI #323 SUCCESS | Maintenir CI verte ; appliquer les migrations seulement après B-02 |
| P0 | Paiement/PSP/légal | **NON AUTORISÉ / preuve externe absente** | Paiement, code/OTP, signature, secret Matt-only ; contrats/inscriptions/avis doivent être obtenus réellement |

## Mise à jour — 2026-12-09 (Taktak)

| Priorité | Tâche | État vérifié | Prochaine action |
| --- | --- | --- | --- |
| **P0** | B-03 page trompeuse sur `canadatoken.ca` (vps2 Coolify 209.145.49.63) | Toujours en ligne le 2026-12-09 | Matt : fusionner PR #3 puis remplacer le contenu dans Coolify vps2, ou jeton Coolify temporaire (O-19) |
| P1 | Suivi de livraison des commandes (écart Katapulk) | Code + T10 prêts, migration non appliquée | Appliquer avec les autres migrations après B-01/B-02 |
| P2 | Avis SMS/WhatsApp par étape | Non fait | Oui de Matt + fournisseur |
| P2 | Photo de preuve de livraison | Non fait | Stockage privé Coolify (B-01/B-02) |
| P2 | Panier multi-commerçants | Non fait | Conception du règlement par commerçant |

## Mise à jour LIVE — 2026-12-06 (Taktak)

| Priorité | Tâche | État vérifié | Prochaine action |
| --- | --- | --- | --- |
| **P0** | **B-03** Page publique `canadatoken.ca` trompeuse (chiffres de marché et achat inexistants) | En ligne maintenant (HTTP 200, 209.145.49.63) | Matt : publier `deploy/holding-page/index.html` ou couper le site |
| P0 | B-04 Accès au projet de base CCT | `nndsraaxbmfqkcruxobl` absent du compte Supabase connecté | Matt : donner l'accès ou confirmer la base Coolify (lié à B-02) |
| P0 | Déployer l'application CCT | Non déployée (`/api/health` 404) ; déploiement verrouillé (`false &&`) | Après B-01/B-02/PSP/légal, accord de Matt par SHA |

## P0 — Resolve product/token identity mismatch from source documents (2026-12-06)

Drive's legacy CubaCoin specification names a Solana token **CUBA**, 9 decimals, 1,000,000,000 initial supply, with payment/exchange/loyalty use cases. Current GitHub README and ADRs define **CCT + CCPT** as approved-merchant closed-loop balances, with fixed CAD/USD/EUR conversion ratios and Solana devnet only. These are materially different product/token contracts. Do not mint, deploy mainnet, create liquidity, or silently rename/convert balances. Matt must confirm the canonical product scope, token symbols/supply/decimals, custody model and legal pathway before a live chain action.

## Competitive product additions — 2026-12-06

- **Implemented on this branch:** merchant fulfillment profile (minimum order, delivery fee, fulfillment modes, service regions, estimated timing), owner-only maintenance, approved-merchant-only public display. Migration: `20261206100000_merchant_fulfillment_profiles.sql`; role regression T9 and source contract regression added. Not applied to production.
- **P1:** provider-backed gift cards and Cuban mobile/internet top-ups; requires signed supplier contract, supported-country catalogue, signed callbacks, idempotency and legal clearance.
- **P1:** auditable order fulfillment status timeline and customer notifications; status transitions must not be inferred from payment.
- **P2:** expiring merchant payment-request links using the same trusted checkout RPC; never direct wallet credit.
- **P2:** immutable pre-payment FX/fee quote receipt.
- Full single-competitor analysis: `docs/COMPETITOR_GAP_ANALYSIS.md`.

## 2026-12-06 — priorité LIVE / accord par opération

| Priorité | Contrôle | État vérifié | Prochain acte |
| --- | --- | --- | --- |
| P0 | Interdire une publication automatique non autorisée | PR #1 : `deploy_pilot` forcé à `false`; aucun deploy tenté | Matt valide **chaque** release SHA, cible LIVE et opération externe, puis un changement contrôlé peut activer le chemin |
| P0 | Banc PostgreSQL 16 | Actions #227 vert : migrations/test RLS/preflight sur base **jetable** | Ne pas présenter le banc comme état de production ; obtenir accès autorisé à la vraie instance Coolify et une sauvegarde restaurable |
| P0 | Architecture Coolify A ou B | Toujours décision Matt B-01 | Ne pas basculer l'auth/RPC/identité avant cette décision |
| P0 | PREUVE LIVE | `canadatoken.ca` / `api/health` non vérifiés, aucun SHA déployé connu | Identifier service/URL réel, consulter les journaux et vérifier le SHA du runtime sans mutation |
| P0 | Source de vérité | GitHub PR #1 + journal Drive 2026-12-06 consultés | Conserver les blocages à jour ; **ne pas fusionner la PR #1 sans Matt** |

---

## Mise à jour — 2026-12-05, 23 h (Taktak, PR #1)

| Priorité | Tâche | État réel | Prochaine vérification |
| --- | --- | --- | --- |
| P0 | Choisir l'architecture Coolify : A (pile Supabase auto-hébergée) ou B (PostgreSQL seul + serveur) | **Bloqué : décision de Matt (B-01)** | Voir `docs/POSTGRES_COOLIFY_MIGRATION.md` § 4 |
| P0 | Accès au PostgreSQL Coolify existant + sauvegarde restaurable testée | **Bloqué : accès (B-02)** | Restaurer une copie sur base jetable avant toute migration |
| P0 | Appliquer les **17** migrations en attente (16 d'octobre + `20261205230000`) | Prouvé sur PostgreSQL 16 vierge ; base réelle non touchée | Rejouer sur une copie restaurée des données réelles |
| P0 | Restaurer la CI | **Fait** : run #225 vert sur `7d5a9b1` | Vérifier la CI de la PR #1 (job `postgres_harness`) |
| P1 | `mcp_access_logs` absent du schéma | Ouvert (géré proprement par l'UI) | Créer la table seulement si la journalisation MCP est voulue |
| P0 | Portes PSP / légales / sanctions / identité `cct` / MFA | Inchangé — bloqué externe | — |

## Reprioritized continuation — 2026-12-05

1. **P0 — Establish the mandated PostgreSQL-on-Coolify target.** Confirm the existing Coolify PostgreSQL service/database and owner-authorized access; take and verify a restorable backup before any schema work. Do not create a paid service or use an unrelated database.
2. **P0 — Reconcile architecture before migrations.** Current code is Supabase-client/Cloudflare-oriented; current owner instruction requires self-hosted PostgreSQL on Coolify. Map every Supabase Auth, RLS, RPC, storage and migration dependency to the approved PostgreSQL runtime/identity contract. Do not run the 16 pending October migrations against an unconfirmed target.
3. **P0 — Restore CI runner allocation.** Latest observed run #218 failed before steps with no runner; get a successful exact-HEAD build/security/HMAC suite before deployment. Do not repeat identical zero-step failures.
4. **P0 — Provider and legal gates.** Obtain the authorized PSP contract/native signature mechanism and documented Canada–Cuba/FINTRAC/sanctions/legal approvals. Until then, no live payment, deposit credit, payout, redemption or public trading.
5. **P1 — TAKATAK identity and transaction-bound MFA.** Implement only through the approved `cct` source/entitlement contract and server-verified transaction-bound step-up.
6. **P1 — Production evidence.** Identify approved host/domain, verify TLS and exact release SHA, database preflight, ledger reconciliation, role/RLS adversarial tests and a rollback plan before any explicitly approved pilot.

Audit facts: HEAD `1cae5d99ad4db10f9695048521b4de9fd4ecdbe9`; no open PRs/issues; no deployment/database mutation performed on 2026-12-05.

# Canada Coin Token — priority task queue

Keep tasks factual and update their state when the actual GitHub/database
result has been verified. Avoid duplicating work in open pull requests.

| Priority | Task | Status | Verification required |
| --- | --- | --- | --- |
| P0 | Enforce merchant CCT/CCPT and KYC/risk in checkout RPC | Code committed | Apply `20261014183000_harden_marketplace_checkout.sql`; test authenticated adversarial calls |
| P0 | Protect payment ingestion RPC from public access | Code committed | Apply `20261014184000_secure_payment_ingest_permissions.sql`; anon/authenticated forbidden; service role permitted |
| P0 | Prevent fabricated orders and balance edits + Twilio OTP bypass | Code committed, CCT DB not updated | Apply `20261014194000_financial_client_write_boundary.sql`; verify signed-in client cannot write orders/ledger or mark phone verified; verify merchant country/status guard |
| P0 | Hide provider config JSON/webhook secrets | Code committed | Verify anon can SELECT only `provider_name,status`; config denied |
| P0 | Prevent repeated deposit credit and webhook event processing | Code committed | Apply `20261014180000_payment_webhook_replay_protection.sql`; reconcile duplicates first |
| P0 | Verify Postgres quote against active exchange rates | Code committed | Apply `20261014181000_enforce_deposit_quote.sql`; direct API tamper rejection |
| P0 | Review settlement/refund/balance double-entry invariants | Settlement+refund SQL hardened; executable read-only ledger audit committed but not run | Apply vetted settlement/refund migrations; execute `scripts/finance-ledger-reconciliation.sql`; reconcile differences before real funds |
| P0 | Connect authorized Supabase project | Blocked: no verified CCT project in connected project list | Do not use unrelated TAKATAK projects; authorize verified CCT database, back up, inspect migration state, apply 16 finance migrations in time order, run BOTH read-only finance/ledger SQL scripts |
| P0 | Get payment provider/financial compliance sign-off | Blocked: external | Counsel, regulatory classification, PSP and Canada–Cuba sanctions clearances |
| P1 | Verify CI build and financial-security regression tests | Blocked: new GitHub runs fail before starting a runner; prior #79 success | Diagnose Actions runner availability/quota/billing/policy; #80-#83 had zero steps and no logs; get latest SHA green after remediation |
| P1 | Add server-verified MFA/step-up bound to transaction | Open | OTP/MFA challenge and server-side verification; never trust a checkbox |
| P1 | Harden conversion RPC concurrency and risk/identity gates | Code committed, database unverified | Apply `20261014185000_harden_cct_conversion.sql`; test same-key parallel calls, changed amount, KYC and risk gates |
| P1 | Secure audit exports, provider config and server log PII | Source hardened; LIVE DB/runtime unverified | Provider `config` column ACL covered by migration/preflight; Reports + Metrics downloads require successful durable `log_report_export` first; webhook ingestion error logs omit external event IDs. Remaining retention/runtime/log sink verification requires production access. |
| P1 | TAKATAK identity integration | Blocked: tenant/source contract | Add authorized `cct` source in master API with scoped permissions; verify entitlements |
| P1 | Identify current public site infrastructure/DNS and deployed commit | Health code + commit SHA injection committed, live host unverified | Fetch `/api/health` on actual approved Worker/public hostname, compare exact full `release` SHA to GitHub + TLS/DNS/Workers logs |
| P1 | Deploy isolated Cloudflare pilot | Blocked: secrets and approval flags | Manual approval, Cloudflare environment credentials, deploy logs, `/api/health` full release SHA verification + smoke test |
| P1 | Verify UX on phone/tablet/desktop | Open | Accessible navigation, checkout, empty/error/pending states, performance |
| P2 | Provider-specific native webhook verification adapter | Canonical HMAC verifier and retry handling tested; native PSP adapter blocked by provider contract | Verify native PSP signatures before canonical HMAC normalization; real duplicate/conflict tests against migrated CCT database |
| P2 | Automated merchant balance reconciliation, backup restore | Open | Recompute from ledger, alert on discrepancy, test restore |
| P2 | Devnet end-to-end Solana payment tests | Open | Non-mainnet wallet, QR and reference signature replay testing |
| P2 | Customer/merchant bilingual content and support polish | Open | French Canadian + English copy, genuine support flows |
| P3 | Public financial launch | Strictly gated | All P0 gates complete, documented approvals, verified operation |

## No-go defaults

Do not enable mainnet, public trading, Canada cash-out,
unapproved Cuba merchant redemption, or automatic deposit confirmation.
Never store service-role or partner signing secrets in `VITE_*` variables.

## Next exact executable task

Inspect the latest GitHub Actions build/security-regression job for `main`.
If failed, correct the code/tests and push. Next, inspect the June 2026
money-moving SQL and strengthen the remaining refund/conversion guards without
changing the public financial launch state. The conversion hardening code is
now committed; verify its SQL deployment and run adversarial tests. The Supabase migration rollout
cannot proceed until authorized project access is available. Run the
read-only live acceptance script immediately after authorized rollout.

---

## New P0 issues found and source corrections pushed (2026-10-14)

| Priority | Work | Actual status | Next validation |
| --- | --- | --- | --- |
| P0 | Prevent browser-paid-order and direct ledger forgeries | Migration 19:40 committed, not applied | Confirm anon/authenticated RPC/table ACLs and malicious direct API mutations are denied |
| P0 | Restrict Twilio OTP verification and merchant approval guard | Migration 19:40 committed, not applied | Verify verified Twilio server path works, customer RPC access blocked, merchant owner cannot edit country/status/risk |
| P0 | Debit merchant token balances on external settlement payout | Migration 19:50 committed, not applied | Reconcile legacy paid settlement records; prove one wallet debit/journal per external payout and no reserve shortfall |
| P0 | Prevent fake paid Solana orders and mainnet operations | Migration 20:00, UI and server changes committed, not applied or rebuilt | Test signed devnet chain verifier before enabling confirmation; confirm admin manual verification remains disabled |
| P0 | Validate immutable wallet journal conservation | Read-only script committed, not executed | Run `scripts/finance-ledger-reconciliation.sql` on verified CCT DB after migrations, review any mismatch |
| P1 | Restore GitHub Actions CI | Blocked externally: new runs fail without jobs starting | Check GitHub Actions runner allocation/plan/billing/permissions; obtain green latest SHA run |

The total pending October finance/security migration files is now **11**.
They must be reviewed and applied in order only after confirming the
CCT-specific Supabase project and independently taking an audit-safe backup.
The connected projects shown during audit belong to other TAKATAK verticals
and must not receive these changes.

**Next executable action for a new agent:** obtain newest GitHub Actions
runner/job evidence, then verify SQL schema/privileges; prepare real devnet
verification only against the correct authorized test environment. Do not
reactivate manually confirmed on-chain payments or live fiat deposits.

---

## Next-source audit outcomes and blockers (2026-10-14)

| Priority | Work | Source status | Required independent verification |
| --- | --- | --- | --- |
| P0 | Buyer debit must have corresponding merchant wallet credit | Updated unapplied 18:30 migration | Test missing merchant wallet rolls back order/buyer spend; run balanced marketplace ledger check |
| P0 | Parallel conversions with different keys must observe daily limit | Updated unapplied 18:50 migration | Simulate distinct keys in concurrent DB sessions; total never exceeds configured max |
| P0 | Canada has no bank cash-out | Updated unapplied 19:00 migration | Canadian bank-transfer settlement RPC denied; existing historical requests reviewed |
| P0 | Browser provider metadata must not inherit legacy column ACLs | Updated unapplied 18:40 migration | Verify all old column grants revoked, only `provider_name,status` readable |
| P0 | Marketplace internal ledger must have paired buyer and seller events | Read-only reconciliation script updated | Run against verified CCT database; stop on one-sided payments |
| P1 | Restore GitHub-hosted CI | No runner, job steps zero in #117 | Owner verifies GitHub Actions allowance, billing/payment status and runner policy; then obtains latest SHA green build |

**Maintain all 11 queued October migration files and apply them only to
the authorized CCT Supabase project after backup and schema review.**
The three original financial deployment gates remain: source CI/build,
real SQL/RLS reconciliation and regulatory/payment partner authorization.

---

## Continuation 2026-10-15 — SQL correctness and Solana replay

| Priority | Item | Code status | Real acceptance |
| --- | --- | --- | --- |
| P0 | SQL migration quoting was invalid in settlement review | Fixed in existing unapplied 19:00 migration; 32-file syntax check added to CI | New SHA must pass Node SQL lint and real PostgreSQL test migration |
| P0 | Settlement flags could be bypassed if pilot mode was false | Request and paid-state RPCs now require both pilot and settlement settings enabled | Signed-in/adversarial and administrative SQL tests on verified CCT project |
| P0 | Admin could reset a previously confirmed Solana request to pending | Unapplied 20:00 SQL + server validator + admin UI fixed | Verify no reopen on confirmed/failed/expired and only pending → failed/expired |
| P1 | Restore GitHub Actions execution | Latest #136 failed with no runner and zero steps | GitHub owner correct runner/billing/policy blocker; complete tests and build on latest SHA |

**No October finance migration has been applied.** The total remains 11
existing October migrations, not 11 plus new files. Do not enable payments
or payouts because these source issues were addressed.

---

## Automated pilot SHA verification — 2026-10-15

| Priority | Item | Actual status | Next acceptance |
| --- | --- | --- | --- |
| P1 | Verify the exact version on a deployed Worker | CI code committed, never executed | Owner supplies the actual isolated `CCT_PILOT_URL`, approves pilot when finance gates pass; deploy job confirms response SHA equals `github.sha` |
| P1 | Prevent a pilot health-check URL from targeting production | HTTPS `*.workers.dev` origin validation added | Run approved deploy against verified Cloudflare Worker with no path/userinfo/query |
| P0 | Restore GitHub runner | Still blocked | Obtain passing full build and runtime proof before any Cloudflare publish |

No new SQL migrations have been applied or approved by this change.
Keep the 11 queued finance migrations and two read-only acceptance
scripts as separate, mandatory database release gates.

---

## Security issue continuation — 2026-10-15

| Priority | Task | Actual status | Required acceptance |
| --- | --- | --- | --- |
| P0 | Prevent users forging fraud/compliance incidents for other accounts | New 20:00 Oct 15 SQL migration committed; not applied | Authenticated and anonymous EXECUTE on `record_fraud_event` denied; trusted backend finance/RPC fraud logging remains operational |
| P0 | Stop cross-account notifications and fabricated success alerts | Server-authority and self-only info RPC restrictions committed; not applied | Verify self "Transfer instructions ready" works, notification to other account / fake success message is denied |
| P0 | Ensure Twilio verified phone belongs to account that requested code | Server route committed; not runtime-tested | Send OTP and verify same (user,phone); reject other user, other phone, old send, rate-limit/audit DB outage, excess failed attempts |
| P0 | Reconcile migration counts | **12** October SQL files pending, **33** migrations in repository | Backup actual existing CCT database, review all 12 in order, verify no prior application, and apply only with authorization |

The new user/phone OTP binding does not satisfy the separate requirement
for server-verified, **transaction-bound** MFA/step-up. Do not lift a
financial block based only on a verified phone profile flag.

---

## 2026-10-15 — Wallet nonce ownership security

| Priority | Work | Actual completion | Mandatory live verification |
| --- | --- | --- | --- |
| P0 | Prevent clients from marking their own Solana wallet links as verified | New 20:10 Oct 15 migration committed, **not applied** | Authenticated direct INSERT or UPDATE `verified=true` is denied |
| P0 | Prevent replay/rotation of a signed Solana wallet nonce | New 3-argument service-role RPC and server validator committed | Correct signed nonce accepted once; expired, used, rotated or concurrent nonce rejected |
| P0 | Retire old Solana wallet verification overload | Legacy (uuid,text) EXECUTE revoked, service role included | Old RPC is uncallable; new (uuid,text,text) is service-role-only |
| P0 | Apply complete CCT security migration set | **13 October migration files now committed**, no authorized CCT DB access | Prove existing project identity, inspect schema and apply migrations chronologically after backup; run both read-only finance acceptance scripts |
| P1 | Restore GitHub Actions | Run #169 failed with zero steps/no runner | Fix Actions allocation/billing/policy; obtain green latest `main` build |

The Solana wallet nonce proves ownership of a public key only. It is
not evidence that any blockchain payment occurred, and does not grant
permission to enable Solana payment confirmation or mainnet.

---

## 2026-10-15 — no unverified bank paid states

| Priority | Item | Current status | Acceptance before financial rollout |
| --- | --- | --- | --- |
| P0 | Remove external settlement "Mark paid" without provider proof | New 20:20 SQL revoke + admin UI fix pushed; not applied | Authenticated/admin/service-role call denied; actual provider-paid proof required for future separate verified path |
| P0 | Prevent admin "Confirm" from minting customer deposit credits | New 20:30 SQL revoke + UI removal pushed; not applied | `confirm_deposit` RPC denied to anon/authenticated/service; no wallet/ledger mutation on manual review |
| P0 | Keep legitimate bank-reference notes and admin rejection working | 20:30 recon RPC redefined; UI direct UPDATE removed | Bank-reference-only succeeds without a NULL notification; `needs_review` and `rejected` work; manually claimed confirmed/matched denied |
| P0 | Apply full finance migration set | **15 October SQL files committed, none applied here** | Correct existing CCT project access; backup, review and sequential migration; signed event, role, accounting and rollback tests |
| P1 | Restore GitHub CI | Zero-step runner failure persists | Get green security syntax/HMAC test and build on latest SHA before pilot |

These safety blocks intentionally prevent fake "paid" states, but do not
complete a native bank/PSP integration; the latter remains a separate
compliance/engineering prerequisite.

---

| P0 | Prevent forged manual webhook event/deposit matches | Browser+service RPC revoked in pending 20:30 migration; admin Match UI removed | Prove arbitrary event/deposit IDs cannot mark processed/matched; implement provider-native verified event matcher with immutable provenance later |

---

## 2026-10-16 — protected field bypass and owner wallet rotation

| Priority | Issue | Source result | Runtime acceptance |
| --- | --- | --- | --- |
| P0 | Guard treated transaction-local `app.guard_bypass` as admin authority | New 20261016150000 migration added, not deployed | With authenticated JWT and `SET LOCAL app.guard_bypass='on'`, merchant jurisdiction/approval/risk and profile phone-verification remain immutable |
| P0 | Merchant Solana wallet address rotation previously needed unsafe GUC | New guard transition and replacement owner-scoped RPC committed | Owner can change valid address; previous `solana_wallet_verified` clears; no nonowner update; previous KYC/approval unaffected |
| P0 | SQL finance release gate must reject old code/privileges | Read-only preflight now inspects function sources and RPC access | Apply to exact migrated CCT DB; reject any protected GUC usage, anon wallet RPC, or missing authorized authenticated wallet RPC |
| P0 | Apply all pending security migrations | **16** October SQL migrations / **37** all-time SQL files now in GitHub | Finance authorization, backup, full schema history review, ordered application and role/JWT tests needed |
| P1 | Hosted CI runner allocation | Still blocked before steps | Restore GitHub Actions and get full security/build green on exact release SHA |

No automatic finance settlement, cash-out, mainnet, public crypto trading
or authenticated-browser privileged bypass has been enabled.
