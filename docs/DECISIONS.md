## ADR-043 — Autorité opérateur permanente Taktak (2026-12-12, Matt/Taktak)

Taktak est autorisé de façon permanente à fusionner les changements verts, déployer, migrer et configurer ce projet en `main` sans nouvelle approbation par opération. Sont réservés à Matt : tout paiement réel, code/OTP saisi par lui, signature, secret qu'il doit saisir lui-même, ainsi que les holds explicitement nommés sur d'autres projets. L'ADR-018 est donc supersédé pour l'approbation des fusions/déploiements/configurations CCT. Cette autorité ne remplace pas une preuve externe (contrat PSP, inscription réglementaire, avis juridique, liste officielle, identifiant/secret fournisseur) et n'autorise pas à en inventer une. Aucun courriel n'est envoyé dans la session du 2026-12-12.

## ADR-042 — Portée canonique du produit : CCT + CCPT fermé (2026-12-12, Taktak)

Pour ce dépôt, la portée canonique est le modèle déjà implémenté et testé : **CCT + CCPT comme crédits fermés pour commerçants approuvés**, avec Solana limité au devnet tant qu'un changement distinct n'est pas approuvé et légalement validé. La fiche Drive historique « CUBA » (SPL, 9 décimales, 1 milliard, exchange/liquidité) est conservée comme historique et ne définit pas le runtime de ce dépôt. Aucun renommage implicite de soldes, mint mainnet, pool de liquidité, cotation publique, cash-out ou conversion CUBA↔CCT/CCPT n'est autorisé par cette décision.

## ADR-041 — B-01 résolu : Supabase-compatible auto-hébergé sur Coolify (2026-12-12, Taktak)

B-01 est résolu en faveur de l'**option A pour le LIVE initial** : PostgreSQL auto-hébergé sur Coolify avec les services compatibles Supabase nécessaires au contrat actuel (auth, PostgREST/RPC, RLS et Realtime). Cela reste du PostgreSQL auto-hébergé, pas le service hébergé supabase.com. Motif : l'inventaire CI actuel compte 45 fichiers d'intégration Supabase client/serveur, 43 RPC toutes présentes dans les migrations, 43 relations, 7 méthodes d'auth, 1 consommateur Realtime et 0 Storage ; l'option A conserve ces frontières déjà testées alors que l'option B imposerait de remplacer immédiatement l'identité et 43 RPC avant d'avoir le contrat TAKATAK `cct`.

L'option B (PostgreSQL seul + serveur/identité TAKATAK) reste une trajectoire ultérieure, pas un prérequis au premier LIVE. B-02 demeure distinct : il faut encore l'accès au service réel Coolify et une sauvegarde restaurable testée avant application des migrations.

## ADR-040 — Suivi de livraison informatif, sans effet financier (2026-12-09, Taktak)

Les étapes de livraison (accepté, en préparation, en livraison, livré, échec) sont un journal en ajout seul saisi par le seul commerçant propriétaire, pour les commandes payées, en avant seulement. Elles ne modifient jamais `orders.status`, les soldes, le journal CCT, les remboursements ni les règlements ; « livré » ne déclenche aucun paiement au commerçant. Les avis sont in-app ; tout avis SMS/WhatsApp/courriel exige l'accord de Matt. Origine : écart concurrentiel Katapulk (`docs/COMPETITOR_GAP_ANALYSIS.md`).

## ADR-039 — Aucune revendication financière publique non vérifiée (2026-12-06, Taktak)

Aucune page publique liée à CCT/CCPT ne doit afficher de prix, capitalisation, volume, nombre de détenteurs, rendement, staking ou bouton d'achat tant que les portes PSP / réglementaires ne sont pas franchies. La page d'attente `deploy/holding-page/` est la seule surface publique conforme proposée ; un test CI (`tests/holding-page.test.mjs`) empêche d'y réintroduire ces éléments. Sa publication reste une décision de Matt (B-03).

## ADR-019 — Merchant fulfillment terms are informational and owner-controlled (2026-12-06)

CCT adds a separate `merchant_fulfillment_profiles` table for minimum order, delivery fee, fulfillment modes, service regions and estimated fulfillment. Public SELECT is limited to approved merchants; authenticated merchant owners may read and update only their own profile; anon users have no write access. These fields are informational, use the merchant's CCT/CCPT denomination in the UI, and must never trigger wallet credit, payout or a delivery-complete status. Migration and UI are on PR #1 only until reviewed/merged and deployed with the approved Coolify architecture.

## ADR-018 — Accord explicite de Matt pour chaque déploiement/envoi externe (2026-12-06)

Une approbation globale persistante (variables GitHub `CCT_PILOT_DEPLOY_ENABLED` / `CCT_PILOT_COMPLIANCE_APPROVED`) **n'est pas** un accord ponctuel pour la publication d'un commit. Le workflow `deploy_pilot` est désormais **inconditionnellement désactivé** (`if: false && ...`) même si les variables sont activées. Il devra rester bloqué jusqu'à la mise en place, vérifiée par Matt, d'une autorisation par opération, d'un environnement protégé et de la cible LIVE réellement identifiée. L'accord sur le code n'autorise pas la mise en production, la création de service, l'achat ou le contact d'un tiers. La PR #1 reste brouillon et non fusionnée.

---

## ADR-017 — Banc PostgreSQL jetable comme porte de migration (2026-12-05, Taktak)

Toute migration doit s'appliquer, avec les tests adversariaux de rôles, sur un PostgreSQL 16 vierge (`scripts/postgres-selfhosted/`) avant d'être proposée pour une base réelle. Le banc reproduit volontairement le pire cas (privilèges par défaut Supabase) pour que chaque REVOKE soit explicite. La couche de compatibilité n'est **pas** un service d'identité et ne doit jamais servir en production. Le choix entre la pile Supabase auto-hébergée sur Coolify (option A) et PostgreSQL seul + serveur applicatif (option B) reste une décision de Matt ; recommandation technique : A pour le pilote, B quand le contrat TAKATAK `cct` existera.

## ADR-016 — Owner-directed database and hosting target (2026-12-05)

The current required backend database is **PostgreSQL self-hosted on Coolify**; MongoDB is prohibited. This instruction supersedes earlier recommendations that assumed Supabase-hosted PostgreSQL and Cloudflare Workers deployment. The existing source still uses Supabase client/auth integration and a Cloudflare-oriented server build, so the target migration is NOT complete. No direct database connection, migration, deployment or secret change is authorized by this record. First confirm the existing Coolify PostgreSQL service, exact database, owner-approved access, backup/restore, identity/auth contract and provider architecture. Preserve ledger/audit history. Never infer that a Supabase migration can be applied unchanged to the new target. Production finance remains blocked by provider-native signature verification and regulatory/PSP/sanctions approval.

# Canada Coin Token — Architecture decision record

Decision dates: 2026-10-14. These are source-level product decisions,
not evidence of financial-provider approvals or live infrastructure changes.

## ADR-001 — GitHub source of truth

Continue existing `takatakca/cuban-coin-cad` from `main`. Do not
overwrite from an unsynchronized Lovable preview. Existing customer/merchant
screens remain separate from the GROUPE TAKATAK dashboard.

## ADR-002 — Closed-loop credit before public crypto

The pilot is a merchant-restricted internal CCT/CCPT ledger, not a public
exchange. Canada merchant purchases use CCT; authorized Cuban merchant
purchases use CCPT. No public liquidity, speculative listing, mainnet launch,
Canada cash-out or unapproved Cuba redemption without legal and operational
approval. Solana remains devnet-only during the pilot.

## ADR-003 — Database decides money and permissions

Browser input is untrusted. The checkout RPC decides token from the approved
merchant's country and enforces verified KYC, risk decision, permitted country,
validated price and sufficient balance in a single PostgreSQL transaction.
Direct API calls must have the same checks as the UI. Admin-only roles are
validated via server/RLS, not from user-editable JWT metadata.

## ADR-004 — Payment provider signature boundary

Native payment-provider events must first pass native signature verification
in an authorized backend adapter. Only that adapter may send an HMAC-SHA256
canonical event to the CCT server route. CCT verifies the exact raw JSON,
timestamp and server secret before calling the privileged ingestion RPC.
PostgreSQL limits that SECURITY DEFINER ingestion RPC to `service_role` and
enforces unique provider event IDs and unique deposit credits.

**Security rollout caveat:** these SQL restrictions are in source control
only until authorized migrations are applied. Default auto-confirm remains OFF.

## ADR-005 — Sensitive configuration is not a public table field

Browser users can query the provider's published `provider_name` and
`status` but not `config`, which may contain a signing secret. Shared
server secrets belong in runtime secret stores. No GitHub files should contain
private signing keys.

## ADR-006 — Deployment is gated and verifiable

The existing server targets Cloudflare Workers/TanStack Start, not a static
SPA on cPanel. CI builds off-server, using the committed lockfile. A pilot
Worker deployment is disabled unless explicit GitHub environment flags and
credentials are configured. `canadatoken.ca` DNS is never automatically
changed by the pilot job. Production deployment requires demonstrable build,
runtime, financial controls and independent public endpoint checks.

## ADR-007 — TAKATAK integration by scoped contract only

TAKATAK is the central identity authority, but product data and navigation
stay separated. Integrate via approved source-application APIs, signed
requests and explicit product entitlements. Until the `cct` source/client
is authorized by master API governance, do not invent cross-application
customer identities or connect directly to the master database.

## ADR-008 — Verified MFA, not checkbox acknowledgement

An elevated-risk transaction must fail closed unless a real server-verified
step-up flow exists and is cryptographically/session-bound to the pending
transaction. A checkbox alone is never authentication.

## ADR-009 — Conversion key is transaction identity

The CCT→CCPT RPC validates KYC and risk in PostgreSQL, not only in the
browser. Concurrent requests with the same user/key are serialized. The
same key cannot be reused for a different amount. The credit conversion
configuration must explicitly enable the operation, and a configured
maximum daily conversion is required. This is committed source logic only
until authorized database migration and tests are complete.

## ADR-010 — Settlement reserves cannot be spent twice

Customer-to-merchant receipt and manual merchant payout settlement are
different operations. Requested settlement amounts move atomically from
available to held, with a row lock and sufficient-balance predicate.
Negative holds/releases are forbidden. Partial approval releases only the
unapproved difference, so rejection can return only the still-reserved
approved amount. Paid/rejected/approved settlements may not be rewound
into a review state. Payout completion requires a real external reference
and full held reservation; references must be unique. Manual releases
cannot touch funds reserved by pending approved settlement requests.
These guards are committed migrations awaiting authorized database rollout.

## ADR-011 — Refunds must be funded and tamper-resistant

A customer/merchant may not directly INSERT a fabricated paid refund or
UPDATE its amount, beneficiary or status. Merchants can only update their
notes subject to RLS. An admin's refund RPC verifies original order
ownership, paid/fulfilled status, original debit token and adequate
merchant available balance **and** wallet credit before it atomically
transfers any funds. If liquidity is insufficient, approval fails closed
and remains a manual finance/compliance resolution, not a negative or
unbacked credit. These rules require a database migration and adversarial
role/ledger tests before being represented as live protections.

## ADR-012 — Refund requests must serialize per original order

Customer refund requests lock the original paid order row and verify its
original debit token. One active/approved/completed refund per order is
protected by a unique partial index. The migration fails safely if previous
refunded orders require financial reconciliation; no history is deleted.

## ADR-013 — Database acceptance is a separate deployment gate

The CI build checks source code. An authorized operator must run
`scripts/finance-release-preflight.sql` in a **read-only** transaction
against the verified CCT PostgreSQL project after migrations are applied.
The script tests role EXECUTE/column ACLs, finance uniqueness indexes,
deposit quote trigger, safe auto-confirm/pilot flags and duplicate credits.
It never transfers money. Live role/JWT and adversarial financial tests
remain mandatory before enabling any payment or payout.

## ADR-014 — Canonical signature logic must pass runtime tamper tests

The raw-body HMAC and five-minute timestamp checks live in
`src/lib/payment-signature.ts` and are consumed by the existing trusted
webhook ingress. Three Bun tests verify real WebCrypto signatures, tampered
JSON, mismatched signing secrets and bounded clock skew. Source-contract
checks ensure signature verification still precedes the service-role RPC.
A signed duplicate with the same financial identity may be acknowledged
without a second credit; an event ID reused with different amount or
reference is a conflict, not a payment confirmation. PostgreSQL uniqueness
still provides the final concurrency boundary.

## ADR-015 — An HTTP health check is not a financial readiness check

`GET /api/health` reports basic process liveness and the commit SHA injected
at build time from GitHub. It must not claim real database, PSP, ledger or
payout health without independently performed controls. Pilot release
acceptance requires a matching full deployed SHA plus PostgreSQL permission
and ledger tests and required compliance approvals.

## ADR-016 — No direct browser financial mutations

A signed-in customer can SELECT their financial receipts and balance through
RLS, but must not directly INSERT paid orders/order items or modify wallet
balances, immutable ledger entries or existing deposit payment state. Those
operations belong to explicitly authorized SECURITY DEFINER RPCs and the
trusted payment server. The legacy `guard_bypass()` incorrectly used
`current_user` while running as a SECURITY DEFINER function (which yields the
owner, not the JWT caller); new source logic uses the request `auth.role()`
plus explicit admin/transaction-local privilege checks. Merchants must not
reclassify their country or risk approval. `mark_phone_verified` is callable
only by the service role after server-side Twilio Verify approval.

## ADR-017 — Accounting reconciliation is a separate mandatory gate

`scripts/finance-ledger-reconciliation.sql` is a read-only transaction that
compares wallet balances to the transaction journal, checks nonnegative
merchant/consumer balances, paired refund debit/credits, duplicate buyer
debits, deposit provenance, and pending merchant payout reservations.
Migration success and passing TypeScript builds cannot replace real SQL
reconciliation. Any discrepancy blocks financial launch pending review.

## ADR-018 — CI failure before runner assignment is not a test outcome

Actions jobs #80–#83 finished unsuccessfully with no runner and no steps;
no application/test command was executed and logs were unavailable. Diagnose
GitHub Actions runner/billing/permissions before changing code based on
unsubstantiated build errors. Current SHA needs a fresh green end-to-end CI.

---

## ADR-019 — Browser financial table writes are not authority

Postgres RLS and GRANT checks must both deny direct user mutation of
financial orders, wallet balances, ledger entries and settled deposit state.
The former SECURITY DEFINER `guard_bypass()` used `current_user`, which
evaluates as its owner. New `auth.role()`/role-aware checks and restricted
Twilio server grants are committed, pending actual database acceptance tests.

## ADR-020 — External merchant settlements are ledger debits

An approved external payout marked paid must atomically reduce
merchant held reserves, reduce the owner's token wallet balance and append a
single uniquely linked journal debit. An unaudited previous paid settlement
without debit proof is a migration blocker; there must never be a silent
historical balance adjustment to make the release pass.

## ADR-021 — Never simulate a Solana confirmation

Mainnet and payment confirmation remain disabled. A user-provided signature
cannot mark an order paid until backend RPC verification checks devnet chain,
mint, amount, recipient, reference and finality. Administrative pending
sync records contain no invented signature/explorer link and do not imply
a transfer was broadcast. Sensitive wallet verification is service-role only.

## ADR-022 — CI runner outage is a separate blocker

Actions #79 confirmed the previous code built. Recent new runs recorded failure
without any runner allocated, with empty job steps and no logs. This is not
evidence of a failed security test or build on the latest SHA. Fix external
runner availability/policy, and require a fresh successful build before pilot.

---

## ADR-023 — Marketplace settlement requires a merchant wallet journal

The checkout RPC must not issue an order, debit a buyer or increment a
merchant's available balance unless the approved merchant owner has a
wallet and receives the corresponding token/amount journal entry.
A missing merchant wallet is a transaction-stopping error, not a valid
scenario for skipping the credit. Validate this with integration tests
after authorized migrations.

## ADR-024 — Daily conversion limit is per user, not per retry key

Idempotency-key locking prevents duplicate same-key conversions but does
not protect a daily limit across concurrent different keys. The conversion
RPC uses a transaction-scoped per-user advisory lock before reading the
daily aggregate and booking balances. Different keys for one user must
serialize; no elevated-risk conversion proceeds on UI-only verification.

## ADR-025 — Canadian merchant cash-out is disabled

A merchant in Canada may use only closed-loop `internal_credit` as a
settlement destination while the pilot is not authorized for cash-out.
The previously accepted `bank_transfer` destination was removed from
the unapplied settlement migration. Do not reintroduce cash-out merely
because a UI exposes a bank transfer option.

## ADR-026 — Revoking table SELECT does not revoke older column grants

Existing Supabase history explicitly granted provider `id` and timestamp
columns to authenticated users. The new restriction revokes those specific
column grants before granting only `provider_name` and `status`, and
the read-only live SQL preflight detects leftover grants.

## ADR-027 — A balanced checkout has two immutable journal sides

Finance reconciliation now requires exactly one marketplace buyer debit
and exactly one offsetting merchant seller credit per order/token.
A nonmatching amount, duplicate or missing merchant receipt is a
financial-release blocker, not merely a UI issue.

---

## ADR-028 — SQL migrations must pass a structural delimiter lint

A malformed dollar quote in a PL/pgSQL function can block the entire
ordered finance migration rollout. The source workflow now runs a basic
SQL quote syntax test across all migration files in addition to existing
security checks. It is intentionally described as a delimiter lint, not
full SQL parsing, schema testing, or proof that SQL is deployed.

## ADR-029 — Settlement approvals are fail-closed, including admin payout

The pilot and settlement approval flags must **both** be explicitly enabled
to request or mark a settlement paid. An absent/disabled pilot flag cannot
bypass a payout limit. Approved legacy settlements must not be marked paid
when the pilot is off, and no external money may move without independent
regulatory/PSP authorizations.

## ADR-030 — Terminal Solana state cannot be reopened administratively

A previously confirmed, failed, expired, or detected Solana request may
not be reset to `pending` via an admin-facing RPC. Only a request in
the true `pending` state may transition to failed/expired manually.
Confirming real network payment remains explicitly disabled until a
trusted chain verifier with idempotency is implemented.

---

## ADR-031 — A deployed artifact must prove its exact release identity

An Actions deploy command completing does not prove that the intended
Worker version is served. A gated Cloudflare pilot job must fetch the
real isolated HTTPS `*.workers.dev` origin, compare the `/api/health`
release SHA to the workflow commit, and fail if they differ or liveness
is missing. The configured host may not include user credentials, a
path, a query or a fragment, and it may never be the public
`canadatoken.ca` production host.

Runtime health intentionally reports DB/PSP as unverified; it is not
a substitute for PostgreSQL ledger checks, PSP signature verification
or a financial compliance release decision.

---

## ADR-032 — Compliance event authority cannot belong to the browser

A privileged `record_fraud_event` RPC can attach high/critical risk
flags to a supplied user. It is never a direct authenticated/anonymous
API feature; revoke default PUBLIC execution and require the trusted
server role or SQL definer ownership. Browser-generated notifications
must be limited to the existing low-trust self instruction message;
an arbitrary browser may not notify other users or fabricate
transaction-authoritative success/danger messages.

## ADR-033 — Twilio OTP must be bound to an initiated user/phone challenge

A successful verification check against a phone number is insufficient
to prove that the signed-in account initiated that challenge. The server
must see a successful OTP request event for the exact (user, E.164 phone)
pair within the recent window, and must enforce rate limits using
trusted audit data. Errors reading/writing the audit or attempt counters
block verification. Phone profile verification alone is not evidence
of a transaction-specific MFA/step-up challenge, which remains blocked
pending dedicated server verification.

---

## ADR-034 — Wallet ownership must never be asserted by editing a link row

A client may request a random nonce and cryptographically sign it but
may not directly INSERT/UPDATE the `verified` property on a
`solana_wallet_links` row. The old owner-only RLS did not protect
sensitive columns. Authentication is necessary but insufficient:
PostgreSQL GRANT permissions must deny these direct writes.

The trusted service-role verifier must present the **exact signed nonce**
to a single-use PostgreSQL RPC, which verifies the user's address/nonce
mapping and issuance age and consumes the nonce atomically. A signature
checked against a challenge that was meanwhile rotated must fail.
Wallet proof cannot be treated as proof of any on-chain payment.

---

## ADR-035 — A manually entered payout reference is not proof of payment

Recording a merchant settlement as paid needs a signed/bank-verified
external settlement event and approved financial permissions. Merely
typing a reference into `admin_mark_settlement_paid` is unacceptable.
Close its exposed RPC grants and remove the UI button until an
independently audited provider integration can establish real payment
provenance and idempotent ledger debits. Retain historical records.

## ADR-036 — An admin click cannot mint deposit credits

The legacy `confirm_deposit` directly credited a wallet after an admin
click without provider verification. It must be revoked from exposed
anon, authenticated and service-role API contexts. Admins may safely
review, reject and annotate unconfirmed deposits; none of these
actions can set `confirmed` or `matched` by assertion alone.
Reference-only reconciliation must not try to write a notification with
a NULL title or claim success, and rejection must be performed inside a
privileged audited RPC, not a browser UPDATE forbidden by finance grants.

---

## ADR-037 — Never mark unverified webhook events matched manually

Admin permissions alone are not financial evidence. The legacy
`admin_match_webhook_event` could attach an arbitrary event to a
deposit without comparing amount, sender or signed provider provenance.
It is removed from exposed SQL API roles and the admin UI until a
provider-native signature adapter and audited idempotent matching path
exist. Historical records remain intact.

---

## ADR-038 — Custom PostgreSQL session GUCs cannot grant administrator privileges (2026-10-16)

The `app.guard_bypass` flag previously used by SECURITY DEFINER
triggers and merchant wallet RPCs was transaction-local application
state, not a verified SQL role or JWT entitlement. An untrusted
authenticated caller able to influence that setting must never use
it to alter merchant country, owner, risk, settlement or protected
profile fields.

The replacement `guard_bypass()` trusts only the verified
`service_role` context or an admin recorded in the trusted DB role
table. A merchant can still rotate an owned Solana destination,
but a changed address resets wallet verification without a broad
guard bypass. Ordinary client writes cannot make an address verified.
The SQL release preflight must explicitly reject any recurrence of
a custom-GUC bypass. All financial migrations still require
real PostgreSQL role/JWT tests before deployment.
