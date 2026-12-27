import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL("../" + path, import.meta.url), "utf8");

test("webhook authenticates raw body before service-role RPC", () => {
  const route = read("src/routes/api/webhooks/payments.$provider.ts");
  const signature = route.indexOf("const verified = await verifySignedBody(request, provider)");
  const ingest = route.indexOf('.rpc("ingest_payment_webhook"');
  assert.ok(signature !== -1 && ingest > signature, "Signature must precede privileged ingestion");
  assert.match(route, /HMAC/);
  const verifier = read("src/lib/payment-signature.ts");
  assert.match(verifier, /WEBHOOK_MAX_CLOCK_SKEW_MS\s*=\s*5\s*\*\s*60\s*\*\s*1000/);
  assert.match(route, /verifyCanonicalPaymentSignature\(secret, timestamp, body, signature\)/);
  assert.match(route, /isValidWebhookTimestamp\(timestamp\)/);
  assert.match(route, /PAYMENT_WEBHOOK_SECRET_/);
  assert.match(route, /payload\.event_type\s*!==\s*"payment\.confirmed"/);
});

test("payment RPC can only be called by service role", () => {
  const sql = read("supabase/migrations/20261014184000_secure_payment_ingest_permissions.sql");
  assert.match(
    sql,
    /REVOKE ALL ON FUNCTION public\.ingest_payment_webhook\([\s\S]*?FROM PUBLIC, anon, authenticated;/i,
  );
  assert.match(
    sql,
    /GRANT EXECUTE ON FUNCTION public\.ingest_payment_webhook\([\s\S]*?TO service_role;/i,
  );
  assert.match(
    sql,
    /REVOKE SELECT ON TABLE public\.payment_providers FROM PUBLIC, anon, authenticated;/i,
  );
  assert.match(
    sql,
    /GRANT SELECT \(provider_name, status\) ON public\.payment_providers TO anon, authenticated;/i,
  );
  assert.match(
    sql,
    /REVOKE SELECT \(id, provider_name, status, created_at, updated_at\)[\s\S]*?FROM PUBLIC, anon, authenticated;/i,
  );
});

test("one deposit cannot be credited twice through the ledger", () => {
  const sql = read("supabase/migrations/20261014180000_payment_webhook_replay_protection.sql");
  assert.match(sql, /CREATE UNIQUE INDEX IF NOT EXISTS uq_cct_webhook_provider_event/i);
  assert.match(sql, /CREATE UNIQUE INDEX IF NOT EXISTS uq_cct_ledger_one_credit_per_deposit/i);
  assert.match(sql, /related_deposit_id IS NOT NULL AND tx_type = 'purchase_credit'/);
  assert.match(sql, /'auto_confirm_matched_deposits'/);
});

test("the database validates customer deposit quotes", () => {
  const sql = read("supabase/migrations/20261014181000_enforce_deposit_quote.sql");
  assert.match(sql, /round\(NEW\.fiat_amount \* v_rate, 4\) <> NEW\.token_amount/);
  assert.match(sql, /NEW\.status <> 'awaiting_payment'/);
  assert.match(sql, /CREATE TRIGGER trg_cct_deposit_quote/i);
});

test("database chooses merchant currency and performs a trusted risk assessment", () => {
  const sql = read("supabase/migrations/20261014183000_harden_marketplace_checkout.sql");
  assert.match(sql, /WHEN 'CU' THEN[\s\S]*?v_token := 'CCPT'/);
  assert.match(sql, /WHEN 'CA' THEN[\s\S]*?v_token := 'CCT'/);
  assert.match(sql, /p_token IS DISTINCT FROM v_token/);
  assert.match(
    sql,
    /IF v_mw IS NULL THEN[\s\S]*?Merchant wallet missing; reconcile before checkout/,
  );
  assert.doesNotMatch(sql, /IF v_mw IS NOT NULL THEN[\s\S]*?merchant_settlement/);
  assert.match(sql, /public\.assess_transaction_risk\(/);
  assert.match(sql, /v_decision IS DISTINCT FROM 'allow'/);
  assert.match(sql, /DROP FUNCTION IF EXISTS public\.purchase_product\(uuid, integer\)/);
  assert.match(sql, /REVOKE ALL ON FUNCTION public\.purchase_product\([\s\S]*?FROM PUBLIC, anon;/);
});

test("transaction UI relies on authoritative server quotes and refuses unverified step-up", () => {
  const transfer = read("src/routes/transfer.tsx");
  const review = read("src/components/TransactionReview.tsx");
  assert.match(transfer, /"issue_transaction_quote" as never/);
  assert.match(transfer, /"execute_transaction_quote" as never/);
  assert.match(transfer, /nextQuote\.merchant_id !== product\.merchant_id/);
  assert.match(transfer, /Date\.parse\(nextQuote\.expires_at\) <= Date\.now\(\)/);
  assert.match(transfer, /p_amount: nextQuote\.debit_amount/);
  assert.match(transfer, /p_token: nextQuote\.debit_token/);
  assert.doesNotMatch(transfer, /supabase\s*\.rpc\(\s*"convert_cct_to_ccpt"/);
  assert.doesNotMatch(transfer, /supabase\s*\.rpc\(\s*"purchase_product"/);
  assert.match(transfer, /risk\.decision !== "allow"/);
  assert.match(review, /quoteExpired/);
  assert.match(review, /const blocked =\s+risk\?\.decision !== "allow"/);
});

test("conversion requires KYC and serializes same idempotency key", () => {
  const sql = read("supabase/migrations/20261014185000_harden_cct_conversion.sql");
  assert.match(sql, /pg_advisory_xact_lock/);
  assert.match(sql, /Idempotency key already used for another amount/);
  assert.match(sql, /hashtextextended\('cct-convert-user:' \|\| v_user::text, 0\)/);
  assert.match(sql, /v_kyc\.status <> 'approved'/);
  assert.match(sql, /public\.assess_transaction_risk\(/);
  assert.match(sql, /v_decision IS DISTINCT FROM 'allow'/);
  assert.match(
    sql,
    /REVOKE ALL ON FUNCTION public\.convert_cct_to_ccpt\(numeric, text\) FROM PUBLIC, anon/,
  );
});

test("settlement reservations cannot mint balance through negative holds or over-release", () => {
  const sql = read("supabase/migrations/20261014190000_harden_settlement_reservations.sql");
  assert.match(
    sql,
    /IF p_amount IS NULL OR p_amount <= 0 THEN RAISE EXCEPTION 'Invalid hold amount'/,
  );
  assert.match(
    sql,
    /IF p_amount IS NULL OR p_amount <= 0 THEN RAISE EXCEPTION 'Invalid release amount'/,
  );
  assert.match(sql, /available_balance >= p_amount/);
  assert.match(sql, /WHEN v_s\.status = 'approved'[\s\S]*?v_s\.approved_amount/);
  assert.match(sql, /AND held_balance >= v_release/);
  assert.match(sql, /AND held_balance >= v_amt/);
  assert.match(sql, /v_held - p_amount < v_reserved/);
  assert.match(sql, /Pilot merchant settlements are disabled/);
  assert.match(sql, /v_pilot_enabled IS DISTINCT FROM true/);
  assert.match(sql, /v_pilot_settlements_enabled IS DISTINCT FROM true/);
  assert.match(
    sql,
    /IF p_destination <> 'internal_credit' THEN[\s\S]*?Canadian cash-out is not authorized/,
  );
  assert.match(sql, /Settlement cannot be reviewed from status/);
  assert.match(sql, /uq_cct_settlement_payment_reference/);
});

test("refund approvals reject forged status, token and unbacked credits", () => {
  const sql = read("supabase/migrations/20261014191000_harden_refund_accounting.sql");
  assert.match(sql, /REVOKE INSERT, UPDATE ON public\.refunds FROM PUBLIC, anon, authenticated/);
  assert.match(sql, /GRANT UPDATE \(merchant_notes\) ON public\.refunds TO authenticated/);
  assert.match(sql, /v_order\.customer_user_id <> v_r\.user_id/);
  assert.match(sql, /v_original_token <> v_r\.token_symbol/);
  assert.match(sql, /v_available IS NULL OR v_available < v_r\.amount/);
  assert.match(sql, /v_merchant_balance IS NULL OR v_merchant_balance < v_r\.amount/);
  assert.match(sql, /AND available_balance >= v_r\.amount/);
  assert.match(sql, /AND balance >= v_r\.amount/);
  assert.match(sql, /v_order\.status NOT IN \('paid','fulfilled'\)/);
});

test("concurrent refund requests are serialized and backed by a real purchase", () => {
  const sql = read("supabase/migrations/20261014192000_harden_refund_request_idempotency.sql");
  assert.match(sql, /CREATE UNIQUE INDEX IF NOT EXISTS uq_cct_one_active_refund_per_order/);
  assert.match(sql, /FOR UPDATE/);
  assert.match(sql, /v_order\.status NOT IN \('paid','fulfilled'\)/);
  assert.match(sql, /AND tx_type = 'marketplace_spend'/);
  assert.match(sql, /Original payment ledger requires review/);
  assert.match(sql, /REVOKE ALL ON FUNCTION public\.request_refund/);
});

test("read-only finance acceptance gate checks live ACL, quote, replay and no-go settings", () => {
  const sql = read("scripts/finance-release-preflight.sql");
  assert.match(sql, /BEGIN TRANSACTION READ ONLY/);
  assert.match(sql, /has_function_privilege\('anon',v_ingest,'EXECUTE'\)/);
  assert.match(
    sql,
    /has_column_privilege\('authenticated','public\.payment_providers','config','SELECT'\)/,
  );
  assert.match(sql, /has_column_privilege\('authenticated','public\.refunds','amount','UPDATE'\)/);
  assert.match(sql, /trg_cct_deposit_quote/);
  assert.match(sql, /uq_cct_ledger_one_credit_per_deposit/);
  assert.match(sql, /uq_cct_one_active_refund_per_order/);
  assert.match(sql, /v_auto IS DISTINCT FROM 'false'::jsonb/);
});

test("verified retry acknowledges only matching financial data after unique constraint", () => {
  const route = read("src/routes/api/webhooks/payments.$provider.ts");
  assert.match(route, /error\.code === "23505"/);
  assert.match(route, /\.eq\("external_event_id", eventId\)/);
  assert.match(route, /previous\.event_id === eventId/);
  assert.match(route, /previous\.amount === amount/);
  assert.match(route, /\(previous\.reference \?\? previous\.memo\) === reference/);
  assert.match(route, /status: "duplicate", event_id: existing\.id/);
  assert.match(route, /Conflicting duplicate payment event/);
});

test("deployment liveness endpoint exposes only the release SHA and avoids fake DB readiness", () => {
  const endpoint = read("src/routes/api/health.ts");
  const workflow = read(".github/workflows/cct-ci.yml");
  assert.match(endpoint, /createFileRoute\("\/api\/health"\)/);
  assert.match(endpoint, /VITE_CCT_RELEASE_SHA/);
  assert.match(endpoint, /financial_database: "not_checked"/);
  assert.match(endpoint, /"Cache-Control": "no-store/);
  assert.match(workflow, /VITE_CCT_RELEASE_SHA/);
});

test("browser cannot mint paid orders, mutate ledger or spoof Twilio phone verification", () => {
  const sql = read("supabase/migrations/20261014194000_financial_client_write_boundary.sql");
  assert.match(sql, /auth\.role\(\) = 'service_role'/);
  assert.match(sql, /NEW\.country := OLD\.country/);
  assert.match(
    sql,
    /REVOKE ALL ON FUNCTION public\.mark_phone_verified\(uuid, text\)[\s\S]*?FROM PUBLIC, anon, authenticated/,
  );
  assert.match(
    sql,
    /GRANT EXECUTE ON FUNCTION public\.mark_phone_verified\(uuid, text\)[\s\S]*?TO service_role/,
  );
  assert.match(
    sql,
    /REVOKE INSERT, UPDATE, DELETE[\s\S]*?public\.orders, public\.order_items,[\s\S]*?public\.wallets, public\.wallet_balances, public\.token_transactions[\s\S]*?FROM PUBLIC, anon, authenticated/,
  );
  assert.match(
    sql,
    /REVOKE UPDATE, DELETE ON TABLE public\.fiat_deposits[\s\S]*?FROM PUBLIC, anon, authenticated/,
  );
  assert.doesNotMatch(sql, /IF current_user not in \('authenticated','anon'\)/);
});

test("read-only financial reconciliation rejects unbacked balances and merchant reserves", () => {
  const sql = read("scripts/finance-ledger-reconciliation.sql");
  assert.match(sql, /BEGIN TRANSACTION READ ONLY/);
  assert.match(sql, /public\.wallet_balances wb[\s\S]*?LEFT JOIN journal j/);
  assert.match(sql, /wb\.balance IS DISTINCT FROM COALESCE\(j\.expected, 0\)/);
  assert.match(sql, /balance < 0/);
  assert.match(sql, /available_balance < 0 OR held_balance < 0 OR pending_balance < 0/);
  assert.match(sql, /tx_type='refund_credit'/);
  assert.match(sql, /tx_type='refund_debit'/);
  assert.match(sql, /purchase_credit' AND related_deposit_id IS NULL/);
  assert.match(sql, /mb\.held_balance < r\.required_hold/);
  assert.match(sql, /tx_type IN \('marketplace_spend','merchant_settlement'\)/);
  assert.match(sql, /count\(\*\) FILTER \(WHERE tx_type='merchant_settlement'\) <> 1/);
  assert.match(sql, /SUM\(amount\) <> 0/);
  assert.match(sql, /ROLLBACK/);
});

test("external paid settlement atomically debits the merchant token wallet", () => {
  const sql = read("supabase/migrations/20261014195000_debit_paid_merchant_settlements.sql");
  assert.match(sql, /ADD COLUMN IF NOT EXISTS related_settlement_id uuid/);
  assert.match(sql, /CREATE UNIQUE INDEX IF NOT EXISTS uq_cct_one_wallet_debit_per_settlement/);
  assert.match(sql, /Prior merchant payouts have no wallet debit evidence/);
  assert.match(sql, /held_balance = held_balance - v_amt/);
  assert.match(sql, /balance = balance - v_amt/);
  assert.match(sql, /AND balance >= v_amt/);
  assert.match(sql, /-v_amt, 'adjustment', v_s.id/);
  assert.match(sql, /IF NOT FOUND OR v_s.status <> 'approved'/);
  assert.match(sql, /key = 'pilot_mode_enabled' AND value = 'true'::jsonb/);
  assert.match(sql, /key = 'pilot_settlements_enabled' AND value = 'true'::jsonb/);
});

test("Solana devnet payment cannot be forged or confirmed from an arbitrary signature", () => {
  const sql = read("supabase/migrations/20261014200000_lock_unverified_solana_confirmation.sql");
  const pay = read("src/lib/solana-pay.functions.ts");
  const solana = read("src/lib/solana.functions.ts");
  const ui = read("src/components/admin/SolanaTab.tsx");
  assert.match(sql, /REVOKE ALL ON FUNCTION public\.mark_solana_wallet_verified\(uuid,text\)/);
  assert.match(
    sql,
    /REVOKE ALL ON FUNCTION public\.admin_confirm_solana_payment\(uuid,text,boolean\)/,
  );
  assert.match(sql, /FROM PUBLIC, anon, authenticated, service_role/);
  assert.match(pay, /network !== "devnet"/);
  assert.match(pay, /pilot_solana_pay_enabled/);
  assert.match(pay, /\.eq\("network", "devnet"\)/);
  assert.doesNotMatch(pay, /export const adminConfirmSolanaPayment/);
  assert.doesNotMatch(solana, /devnet-sim-/);
  assert.match(solana, /p_status: "pending"/);
  assert.match(solana, /p_signature: null/);
  assert.doesNotMatch(ui, /confirmPayment\(\s*p\.id\s*,?\s*\)/);
  assert.match(sql, /CREATE OR REPLACE FUNCTION public\.admin_mark_solana_payment/);
  assert.match(sql, /v_request\.status <> 'pending'/);
  assert.match(sql, /p_status NOT IN \('failed','expired'\)/);
  assert.match(pay, /status: z\.enum\(\["failed", "expired"\]\)/);
  assert.match(ui, /p\.status === "pending"/);
});

test("Cloudflare pilot validates live commit SHA only on an isolated Worker URL", () => {
  const workflow = read(".github/workflows/cct-ci.yml");
  assert.match(workflow, /CCT_PILOT_DEPLOY_ENABLED == 'true'/);
  assert.match(workflow, /CCT_PILOT_COMPLIANCE_APPROVED == 'true'/);
  assert.match(workflow, /CCT_PILOT_URL: /);
  assert.match(workflow, /url\.scheme != "https"/);
  assert.match(workflow, /url\.hostname\.endswith\("\.workers\.dev"\)/);
  assert.match(workflow, /url\.username or url\.password or url\.port/);
  assert.match(workflow, /url\.path or url\.query or url\.fragment/);
  assert.match(workflow, /\/api\/health/);
  assert.match(workflow, /data\.get\("release"\) != os\.environ\["EXPECTED_SHA"\]/);
  assert.match(workflow, /financial_database"\) != "not_checked"/);
});

test("browser users cannot forge fraud/compliance incidents or notify other accounts", () => {
  const sql = read("supabase/migrations/20261015200000_secure_fraud_and_notification_rpcs.sql");
  assert.match(
    sql,
    /REVOKE ALL ON FUNCTION public\.record_fraud_event\([\s\S]*?FROM PUBLIC, anon, authenticated/,
  );
  assert.match(
    sql,
    /GRANT EXECUTE ON FUNCTION public\.record_fraud_event\([\s\S]*?TO service_role/,
  );
  assert.match(sql, /v_caller = p_user_id/);
  assert.match(sql, /Cannot notify another user/);
  assert.match(sql, /Client cannot create authoritative notifications/);
  assert.match(sql, /btrim\(p_title\) <> 'Transfer instructions ready'/);
  assert.match(sql, /p_type IS DISTINCT FROM 'info'/);
  assert.match(
    sql,
    /REVOKE ALL ON FUNCTION public\.create_notification\([\s\S]*?FROM PUBLIC, anon/,
  );
});

test("Twilio verification is bound to the account's own recent phone request", () => {
  const ts = read("src/lib/twilio.functions.ts");
  assert.match(ts, /\.eq\("user_id", userId\)/);
  assert.match(ts, /\.eq\("event_type", "otp_request"\)/);
  assert.match(ts, /\.contains\("metadata", \{ phone: data\.phone \}\)/);
  assert.match(ts, /challengeError \|\| sends === null \|\| sends === 0/);
  assert.match(ts, /\.eq\("event_type", "otp_verify_failed"\)/);
  assert.match(ts, /if \(failures >= 5\)/);
  assert.match(ts, /if \(error\) \{[\s\S]*?Security audit is unavailable/);
  assert.match(ts, /limitError \|\| count === null/);
});

test("database release preflight verifies fraud RPC grants", () => {
  const sql = read("scripts/finance-release-preflight.sql");
  assert.match(sql, /v_record_fraud := to_regprocedure/);
  assert.match(sql, /has_function_privilege\('authenticated',v_record_fraud,'EXECUTE'\)/);
  assert.match(sql, /has_function_privilege\('service_role',v_record_fraud,'EXECUTE'\)/);
});

test("Solana wallet ownership proof is bound to a fresh single-use server nonce", () => {
  const sql = read("supabase/migrations/20261015201000_solana_wallet_nonce_binding.sql");
  const server = read("src/lib/solana.functions.ts");
  const preflight = read("scripts/finance-release-preflight.sql");
  assert.match(sql, /REVOKE INSERT, UPDATE, DELETE ON TABLE public\.solana_wallet_links/);
  assert.match(sql, /REVOKE ALL ON FUNCTION public\.mark_solana_wallet_verified\(uuid,text\)/);
  assert.match(sql, /p_nonce text/);
  assert.match(sql, /AND nonce = p_nonce/);
  assert.match(sql, /nonce_issued_at >= now\(\) - interval '10 minutes'/);
  assert.match(sql, /nonce = NULL, nonce_issued_at = NULL/);
  assert.match(sql, /IF v_id IS NULL THEN/);
  assert.match(
    sql,
    /GRANT EXECUTE ON FUNCTION public\.mark_solana_wallet_verified\(uuid,text,text\)/,
  );
  assert.match(server, /age > 10 \* 60 \* 1000/);
  assert.match(server, /pub\.length !== 32 \|\| sig\.length !== 64/);
  assert.match(server, /p_nonce: nonce/);
  assert.match(
    preflight,
    /has_table_privilege\('authenticated','public\.solana_wallet_links','UPDATE'\)/,
  );
  assert.match(preflight, /v_solana_verify_legacy/);
});

test("unverified external merchant payout can never be marked paid from API", () => {
  const sql = read(
    "supabase/migrations/20261015202000_disable_unverified_external_settlement_paid.sql",
  );
  const panel = read("src/components/admin/SettlementsTab.tsx");
  const preflight = read("scripts/finance-release-preflight.sql");
  assert.match(sql, /REVOKE ALL ON FUNCTION public\.admin_mark_settlement_paid\(uuid,text,text\)/);
  assert.match(sql, /FROM PUBLIC, anon, authenticated, service_role/);
  assert.doesNotMatch(panel, /sb\s*\.rpc\(\s*"admin_mark_settlement_paid"/);
  assert.doesNotMatch(panel, /onClick=\{\s*markPaid\s*\}/);
  assert.match(panel, /External payout recording is disabled/);
  assert.match(preflight, /has_function_privilege\('authenticated',v_mark_paid,'EXECUTE'\)/);
  assert.match(preflight, /has_function_privilege\('service_role',v_mark_paid,'EXECUTE'\)/);
});

test("manual deposit cannot mint credits; safe review/rejection remains functional", () => {
  const sql = read(
    "supabase/migrations/20261015203000_disable_unverified_manual_deposit_credit.sql",
  );
  const ui = read("src/routes/admin.tsx");
  const gate = read("scripts/finance-release-preflight.sql");
  assert.match(sql, /REVOKE ALL ON FUNCTION public\.confirm_deposit\(uuid\)/);
  assert.match(sql, /FROM PUBLIC, anon, authenticated, service_role/);
  assert.match(sql, /CREATE OR REPLACE FUNCTION public\.admin_set_deposit_recon/);
  assert.match(sql, /p_status NOT IN \('needs_review','rejected'\)/);
  assert.match(sql, /Unverified deposit confirmation is disabled/);
  assert.match(sql, /IF p_status IS NOT NULL THEN[\s\S]*?INSERT INTO public\.notifications/);
  assert.match(sql, /THEN 'rejected'::public\.deposit_status ELSE status END/);
  assert.doesNotMatch(ui, /\.rpc\(\s*"confirm_deposit"/);
  assert.doesNotMatch(ui, /onClick=\{\s*\(\)\s*=>\s*\{?\s*confirmDep\(/);
  assert.doesNotMatch(ui, /from\(\s*"fiat_deposits"\s*\)\s*\.update\(\s*\{\s*status:\s*"rejected"/);
  assert.match(ui, /Manual deposit confirmation is disabled/);
  assert.match(gate, /has_function_privilege\('service_role',v_confirm_deposit,'EXECUTE'\)/);
});

test("unverified admin webhook/deposit matching cannot claim a processed event", () => {
  const sql = read(
    "supabase/migrations/20261015203000_disable_unverified_manual_deposit_credit.sql",
  );
  const ui = read("src/routes/admin.tsx");
  const gate = read("scripts/finance-release-preflight.sql");
  assert.match(sql, /REVOKE ALL ON FUNCTION public\.admin_match_webhook_event\(uuid,uuid\)/);
  assert.match(sql, /FROM PUBLIC, anon, authenticated, service_role/);
  assert.doesNotMatch(ui, /\.rpc\(\s*"admin_match_webhook_event"/);
  assert.doesNotMatch(ui, /onClick=\{\s*\(\)\s*=>\s*\{?\s*matchEvent\(/);
  assert.match(ui, /Needs verified provider evidence/);
  assert.match(gate, /has_function_privilege\('authenticated',v_match_event,'EXECUTE'\)/);
  assert.match(gate, /has_function_privilege\('service_role',v_match_event,'EXECUTE'\)/);
});

test("financial protected-field guard never trusts a client-settable Postgres GUC", () => {
  const sql = read("supabase/migrations/20261016150000_remove_untrusted_guard_guc.sql");
  const guard = sql
    .split("CREATE OR REPLACE FUNCTION public.guard_bypass()")[1]
    ?.split("REVOKE ALL ON FUNCTION public.guard_bypass()")[0];
  assert.ok(guard, "guard_bypass replacement must exist");
  assert.match(guard, /auth\.role\(\) = 'service_role'/);
  assert.match(guard, /public\.has_role\(auth\.uid\(\), 'admin'/);
  assert.doesNotMatch(guard, /current_setting\s*\(/);
  assert.doesNotMatch(guard, /current_user/);
  const merchant = sql
    .split("CREATE OR REPLACE FUNCTION public.guard_merchant_admin_fields()")[1]
    ?.split("REVOKE ALL ON FUNCTION public.guard_merchant_admin_fields()")[0];
  assert.ok(merchant, "merchant protected-field trigger must exist");
  for (const field of [
    "country",
    "status",
    "risk_level",
    "settlement_allowed",
    "cuba_redemption_allowed",
    "owner_user_id",
    "approved_by",
  ]) {
    assert.match(merchant, new RegExp(`NEW\\.${field} := OLD\\.${field}`));
  }
  assert.match(merchant, /NEW\.solana_wallet_address IS DISTINCT FROM OLD\.solana_wallet_address/);
  assert.match(merchant, /NEW\.solana_wallet_verified := false/);
  assert.match(merchant, /NEW\.solana_wallet_verified_at := NULL/);
  assert.ok(
    merchant.indexOf("IF NEW.solana_wallet_address IS DISTINCT FROM OLD.solana_wallet_address") <
      merchant.indexOf("IF public.guard_bypass() THEN RETURN NEW; END IF;"),
    "rotating the address must clear verification even for authorized admins",
  );

  const rpc = sql.split("CREATE OR REPLACE FUNCTION public.merchant_set_solana_wallet(")[1];
  assert.ok(rpc);
  assert.doesNotMatch(rpc, /set_config\s*\(/);
  assert.match(rpc, /owner_user_id=v_user/);
  assert.doesNotMatch(rpc, /solana_wallet_verified\s*=\s*true/);
  const preflight = read("scripts/finance-release-preflight.sql");
  assert.match(preflight, /pg_get_functiondef\(v_protected_guard::oid\)/);
  assert.match(preflight, /pg_get_functiondef\(v_merchant_solana_wallet::oid\)/);
  assert.match(preflight, /current_setting\[\[:space:\]\]\*\[\(\]/);
  assert.match(preflight, /set_config\[\[:space:\]\]\*\[\(\]/);
});

test("external deployment stays disabled until Matt approves that specific LIVE release", () => {
  const workflow = read(".github/workflows/cct-ci.yml");
  const deployJob = workflow.split("  deploy_pilot:")[1];
  assert.ok(deployJob, "guarded deployment job must exist");
  assert.match(
    deployJob,
    /if: >-\s*false &&\s*github\.event_name == 'workflow_dispatch'/,
    "persistent variables or ordinary main pushes must never deploy externally",
  );
  assert.match(deployJob, /environment: cct-pilot/);
  assert.match(deployJob, /github\.ref == 'refs\/heads\/main'/);
  assert.match(deployJob, /CCT_PILOT_COMPLIANCE_APPROVED == 'true'/);
});

test("disposable PostgreSQL harness refuses real database names and existing schemas", () => {
  const script = read("scripts/postgres-selfhosted/apply-migrations.sh");
  const workflow = read(".github/workflows/cct-ci.yml");
  assert.match(script, /db_name=\$\(/);
  assert.match(script, /if \[ "\$db_name" != "cct_harness" \]/);
  assert.match(script, /pg_catalog\.pg_tables where schemaname !~/);
  assert.match(script, /schemaname <> 'information_schema'/);
  assert.match(workflow, /Prove harness refuses non-disposable PostgreSQL databases/);
  assert.match(workflow, /postgresql:\/\/postgres:postgres@localhost:5432\/postgres/);
  assert.match(workflow, /Unsafe: migration harness accepted a non-disposable database/);
});

test("merchant fulfillment policies are public only after approval and editable only by their owner", () => {
  const sql = read("supabase/migrations/20261206100000_merchant_fulfillment_profiles.sql");
  const owner = read("src/routes/merchant.index.tsx");
  const storefront = read("src/routes/m.$merchantId.tsx");
  assert.match(sql, /ENABLE ROW LEVEL SECURITY/);
  assert.match(sql, /m\.status = 'approved'/);
  assert.match(sql, /m\.owner_user_id = auth\.uid\(\)/);
  assert.match(
    sql,
    /GRANT SELECT ON TABLE public\.merchant_fulfillment_profiles TO anon, authenticated/,
  );
  assert.match(
    sql,
    /GRANT INSERT \([\s\S]*?\) ON public\.merchant_fulfillment_profiles TO authenticated/,
  );
  assert.match(
    sql,
    /GRANT UPDATE \([\s\S]*?\) ON public\.merchant_fulfillment_profiles TO authenticated/,
  );
  assert.match(sql, /fulfillment_modes <@ ARRAY\['pickup','delivery','onsite','digital'\]/);
  assert.match(owner, /merchant_fulfillment_profiles"\)\.upsert/);
  assert.match(owner, /fulfillmentModes\s*\.split/);
  assert.match(storefront, /merchant_fulfillment_profiles/);
  assert.match(storefront, /Minimum order/);
  assert.match(storefront, /Delivery fee/);
  assert.match(storefront, /Service regions/);
});

test("unquoted transfer reviews fail closed without invented transaction terms", () => {
  const review = read("src/components/TransactionReview.tsx");
  const transfer = read("src/routes/transfer.tsx");
  const legacy = read("src/components/ConvertButton.tsx");
  assert.ok(review.includes("!details.rate?.trim() || !details.fee?.trim()"));
  assert.ok(review.includes("disabled={busy || blocked || !risk}"));
  assert.ok(transfer.includes('"Server quote pending"'));
  assert.ok(transfer.includes('"Not confirmed"'));
  // Prettier wraps JSX text: compare it with runs of whitespace collapsed.
  assert.ok(
    transfer
      .replace(/\s+/g, " ")
      .includes(
        "The debit token, amount, fees and recipient binding are confirmed only by the server quote at review.",
      ),
  );
  assert.ok(!/>\s*None\s*<\/dd>/.test(transfer));
  assert.ok(!transfer.includes("paymentToken"));
  assert.ok(legacy.includes("<Button disabled"));
  assert.ok(!/supabase\s*\.rpc/.test(legacy));
});

test("transaction quotes are server-authored, single-use and close legacy money RPCs", () => {
  const sql = read("supabase/migrations/20261210130000_transaction_quote_storage.sql");
  const harness = read("scripts/postgres-selfhosted/apply-migrations.sh");
  const race = read("scripts/postgres-selfhosted/quote-concurrency-test.sh");
  assert.match(sql, /CREATE TABLE public\.transaction_quotes/);
  assert.match(sql, /user_id uuid NOT NULL REFERENCES auth\.users/);
  assert.match(sql, /expires_at timestamptz NOT NULL/);
  assert.match(sql, /FOR UPDATE/);
  assert.match(sql, /clock_timestamp\(\) >= q\.expires_at/);
  assert.match(sql, /q\.consumed_at IS NOT NULL/);
  assert.match(sql, /transaction_quote_conversion_fee/);
  assert.match(sql, /transaction_quote_marketplace_fee/);
  assert.match(sql, /Non-zero conversion fee settlement is not approved/);
  assert.match(sql, /Non-zero marketplace fee settlement is not approved/);
  assert.match(
    sql,
    /REVOKE ALL ON FUNCTION public\.convert_cct_to_ccpt\(numeric,text\)[\s\S]*?authenticated, service_role/,
  );
  assert.match(
    sql,
    /REVOKE ALL ON FUNCTION public\.purchase_product\(uuid,integer,public\.token_symbol\)[\s\S]*?authenticated, service_role/,
  );
  assert.match(sql, /GRANT EXECUTE ON FUNCTION public\.issue_transaction_quote/);
  assert.match(sql, /GRANT EXECUTE ON FUNCTION public\.execute_transaction_quote/);
  assert.match(harness, /quote-functional-tests\.sql/);
  assert.match(harness, /quote-concurrency-test\.sh/);
  assert.match(race, /both executions succeeded/);
  assert.match(race, /Quote already consumed/);
});

test("quote UI binds displayed amount, rate, fee, recipient and expiry to the server response", () => {
  const transfer = read("src/routes/transfer.tsx");
  const review = read("src/components/TransactionReview.tsx");
  assert.match(transfer, /youSend: \{ amount: quote\.debit_amount, token: quote\.debit_token \}/);
  assert.match(
    transfer,
    /theyReceive: \{ amount: quote\.credit_amount, token: quote\.credit_token \}/,
  );
  assert.match(
    transfer,
    /rate: `\$\{quote\.rate\} \$\{quote\.credit_token\} per \$\{quote\.debit_token\}`/,
  );
  assert.match(transfer, /fee: `\$\{quote\.fee\} \$\{quote\.fee_token\}`/);
  assert.match(transfer, /expiresAt: quote\.expires_at/);
  assert.match(transfer, /quote && product\?\.merchants\?\.business_name/);
  assert.match(review, /Quote expires/);
  assert.match(review, /current, unexpired server quote/);
});

test("admin CSV exports require a durable audit record before download", () => {
  const reports = read("src/components/admin/ReportsTab.tsx");
  const metrics = read("src/components/admin/MetricsTab.tsx");

  const reportsAudit = reports.indexOf('await sb.rpc("log_report_export"');
  const reportsDownload = reports.indexOf("a.click()");
  assert.ok(
    reportsAudit !== -1 && reportsDownload > reportsAudit,
    "Compliance export must audit before download",
  );
  assert.match(reports, /if \(auditError\)[\s\S]*?No file was downloaded/);

  const metricsAudit = metrics.indexOf('await sb.rpc("log_report_export"');
  const metricsDownload = metrics.indexOf("a.click()");
  assert.ok(
    metricsAudit !== -1 && metricsDownload > metricsAudit,
    "Metrics export must audit before download",
  );
  assert.match(metrics, /p_date_from: sinceISO\(win\)/);
  assert.match(metrics, /p_date_to: new Date\(\)\.toISOString\(\)/);
  assert.match(metrics, /p_file_name: fileName/);
  assert.match(metrics, /if \(auditError\)[\s\S]*?No file was downloaded/);
  assert.doesNotMatch(metrics, /\.then\(\s*\(\)\s*=>\s*\{\s*\},\s*\(\)\s*=>\s*\{\s*\},?\s*\)/);
});

test("payment webhook errors do not log external event identifiers", () => {
  const route = read("src/routes/api/webhooks/payments.$provider.ts");
  assert.match(
    route,
    /Verified event ingestion failed", \{\s+provider,\s+code: error\.code,?\s+\}/,
  );
  assert.doesNotMatch(route, /Verified event ingestion failed",\s*\{\s*provider,\s*eventId/);
});
test("order fulfillment timeline is owner-only, forward-only, append-only and never touches money", () => {
  const sql = read("supabase/migrations/20261209090000_order_fulfillment_timeline.sql");
  assert.match(
    sql,
    /REVOKE ALL ON TABLE public\.order_fulfillment_events FROM PUBLIC, anon, authenticated/,
  );
  assert.match(sql, /GRANT SELECT ON TABLE public\.order_fulfillment_events TO authenticated/);
  assert.doesNotMatch(sql, /GRANT (INSERT|UPDATE|DELETE|ALL)[^;]*order_fulfillment_events/);
  assert.match(sql, /SECURITY DEFINER\s+SET search_path = public/);
  assert.match(sql, /v_merchant\.owner_user_id IS DISTINCT FROM v_uid/);
  assert.match(sql, /v_order\.status <> 'paid'/);
  assert.match(sql, /stage must move forward/);
  assert.match(sql, /fulfillment already closed/);
  assert.match(
    sql,
    /REVOKE ALL ON FUNCTION public\.merchant_advance_order_stage[\s\S]*?FROM PUBLIC, anon;/,
  );
  // Informational only: no financial table is written by this migration.
  assert.doesNotMatch(
    sql,
    /UPDATE\s+public\.(orders|wallet_balances|merchant_balances|token_transactions|refunds|settlement)/i,
  );
  const harness = read("scripts/postgres-selfhosted/role-tests.sql");
  assert.match(harness, /T10 OK/);
  const ui = read("src/components/MerchantOrderStageControl.tsx");
  assert.match(ui, /rpc\("merchant_advance_order_stage"/);
  assert.doesNotMatch(
    read("src/components/OrderFulfillmentTimeline.tsx"),
    /\.(insert|update|upsert|delete)\(/,
  );
});
test("notifications reach users live without widening access, and never leak across accounts", () => {
  const sql = read("supabase/migrations/20261211220000_notifications_realtime_publication.sql");
  assert.match(sql, /ALTER PUBLICATION supabase_realtime ADD TABLE public\.notifications/);
  assert.match(
    sql,
    /IF EXISTS \(SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime'\)/,
  );
  assert.doesNotMatch(sql, /\bGRANT\b|DISABLE ROW LEVEL SECURITY|CREATE POLICY/);
  const panel = read("src/components/NotificationsPanel.tsx");
  assert.match(panel, /setItems\(\[\]\); \/\/ never show the previous account's notifications/);
  assert.match(panel, /forGeneration !== generation\.current/);
  assert.match(panel, /channel\(`notifications:\$\{userId\}`\)/);
  assert.match(panel, /filter: `user_id=eq\.\$\{userId\}`/);
  assert.match(panel, /clearInterval\(timer\)/);
  assert.match(panel, /removeChannel\(ch\)/);
  assert.match(read("scripts/postgres-selfhosted/role-tests.sql"), /T11 OK/);
});
test("KYC and dispute guards run as the caller and browsers cannot write those tables directly", () => {
  const sql = read("supabase/migrations/20261212020000_fix_security_definer_guards.sql");
  assert.match(sql, /ALTER FUNCTION public\.guard_kyc_admin_fields\(\) SECURITY INVOKER;/);
  assert.match(sql, /ALTER FUNCTION public\.guard_dispute_admin_fields\(\) SECURITY INVOKER;/);
  assert.match(
    sql,
    /REVOKE INSERT, UPDATE, DELETE ON TABLE public\.kyc_cases, public\.disputes\s+FROM PUBLIC, anon, authenticated;/,
  );
  const fn = sql.slice(sql.indexOf("CREATE OR REPLACE FUNCTION public.open_dispute"));
  assert.doesNotMatch(fn, /status='disputed'/);
  assert.match(read("scripts/postgres-selfhosted/role-tests.sql"), /T13 OK/);
  // The application only writes these tables through SECURITY DEFINER RPCs.
  for (const f of [
    "src/routes/kyc.tsx",
    "src/routes/disputes.tsx",
    "src/routes/orders.$orderId.tsx",
    "src/routes/admin.tsx",
  ]) {
    assert.doesNotMatch(
      read(f),
      /from\(\s*"(kyc_cases|disputes)",?\s*\)[^;]*\.(insert|update|upsert|delete)\(/,
    );
  }
});

test("sanctions screening is server-only, name-based, fail-closed on matches and guarded by the 1992 FEMA order", () => {
  const sql = read("supabase/migrations/20261212010000_sanctions_screening.sql");
  assert.match(
    sql,
    /REVOKE ALL ON TABLE public\.sanctions_list_versions, public\.sanctions_list_entries,\s+public\.sanctions_screenings FROM PUBLIC, anon, authenticated/,
  );
  assert.doesNotMatch(sql, /GRANT [^;]*sanctions_list_entries[^;]*TO authenticated/);
  assert.doesNotMatch(sql, /GRANT (INSERT|UPDATE|DELETE|ALL)[^;]*TO (anon|authenticated)/);
  assert.match(sql, /foreign sanctions list % refused: counsel approval required/);
  assert.match(sql, /'sanctions_foreign_lists_counsel_approved', 'false'::jsonb/);
  assert.match(sql, /'sanctions_screening_required', 'false'::jsonb/);
  assert.match(sql, /IF FOUND AND v_last\.status <> 'clear' THEN\s+RETURN false;/);
  // Latest result is chosen by a strict write order, never by a timestamp tie.
  assert.match(sql, /seq\s+bigint GENERATED ALWAYS AS IDENTITY UNIQUE/);
  assert.match(sql, /ORDER BY seq DESC LIMIT 1/);
  assert.doesNotMatch(sql, /ORDER BY created_at DESC, id DESC/);
  assert.match(
    sql,
    /auth\.role\(\) IS DISTINCT FROM 'service_role' AND NOT public\.has_role\(v_uid, 'admin'\)/,
  );
  // Matching uses names only: the subject-name function never reads a country column.
  const names = sql.slice(
    sql.indexOf("FUNCTION public.sanctions_subject_names"),
    sql.indexOf("FUNCTION public.screen_subject"),
  );
  assert.doesNotMatch(names, /country/);
  assert.match(read("scripts/postgres-selfhosted/role-tests.sql"), /T12 OK/);
});

test("activity dates filter financial history in PostgreSQL, not just the visible list", () => {
  const source = read("src/lib/activity.ts");
  const page = read("src/routes/activity.tsx");
  assert.match(source, /export function activityBounds\(/);
  assert.match(source, /\.setDate\(next\.getDate\(\) \+ 1\)/);
  assert.match(source, /filtered\.gte\("created_at", from\)/);
  assert.match(source, /filtered\.lt\("created_at", until\)/);
  assert.match(source, /Transaction history is temporarily unavailable/);
  assert.match(source, /merchants\?\.country === "CU" \? "CCPT" : "CCT"/);
  assert.match(
    page,
    /fetchActivity\(user\.id, \{ from: from \|\| undefined, to: to \|\| undefined \}\)/,
  );
  assert.match(page, /id="activity-from"/);
  assert.match(page, /id="activity-to"/);
  assert.match(page, /Clear dates/);
  assert.match(page, /role="alert"/);
  assert.match(page, /50 most recent records per activity type/);
  assert.match(source, /query\.eq\("id", exact\.id\)\.limit\(1\)/);
  assert.match(source, /exact\.kind === kind/);
  assert.match(
    source,
    /fetchActivity\(userId, \{\}, \{ kind: kind as ActivityItem\["kind"\], id \}\)/,
  );
  assert.match(source, /\^\(deposit\|conversion\|order\|refund\|solana\)_/);
  const receipt = read("src/routes/activity.$transactionId.tsx");
  assert.match(receipt, /Receipt temporarily unavailable/);
  assert.match(receipt, /setRetryCount\(\(n\) => n \+ 1\)/);
});

test("quote concurrency harness cannot misread a successful grep under pipefail", () => {
  const script = read("scripts/postgres-selfhosted/quote-concurrency-test.sh");
  assert.match(script, /grep -q "Quote already consumed" "\$o1" "\$o2"/);
  assert.doesNotMatch(script, /cat "\$o1" "\$o2" \| grep -q/);
});
