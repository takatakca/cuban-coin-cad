# Environment Setup — Canada Coin Token

This document lists every environment variable required to run the platform
and how to source each one. Set runtime values in the explicitly approved Cloudflare Worker deployment
and browser-safe values at Vite build time. This project no longer assumes
a Lovable Cloud deployment. Confirm the actual hosting target first.

## Server (runtime)

| Variable | Purpose | Source |
| --- | --- | --- |
| `SUPABASE_URL` | Server-side Supabase URL | Approved existing CCT Supabase project; Worker runtime |
| `SUPABASE_PUBLISHABLE_KEY` | Used by auth-middleware RLS client | Approved existing CCT Supabase project; Worker runtime |
| `SUPABASE_SERVICE_ROLE_KEY` | Admin client; bypasses RLS | Approved existing CCT project; Cloudflare **runtime secret only** |
| `TWILIO_ACCOUNT_SID` | Twilio account | Twilio console |
| `TWILIO_AUTH_TOKEN` | Twilio auth | Twilio console |
| `TWILIO_VERIFY_SERVICE_SID` | OTP verify service | Twilio Verify |
| `SOLANA_TREASURY_PUBLIC_KEY` | Devnet treasury wallet | Solana CLI (`solana-keygen new`) |
| `PAYMENT_WEBHOOK_SECRET_<PROVIDER>` | Server-only 32+ character HMAC secret for trusted payment adapter (`INTERAC_BUSINESS`, etc.) | Generate securely; do not put in Git or VITE_ variables |

## Client (`VITE_*`)

| Variable | Purpose |
| --- | --- |
| `VITE_SUPABASE_URL` | Browser client |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Browser client |
| `VITE_SUPABASE_PROJECT_ID` | Used by debug tooling |

Never use a `VITE_` variable to hold a service-role key. Never read
`process.env.*` at module scope in code that ships to the browser.

## Toggleable platform settings (database)

Set via `/admin → Launch`. These are stored in `platform_settings`.

| Key | Default | Notes |
| --- | --- | --- |
| `registration_enabled` | true | |
| `deposits_enabled` | true | |
| `marketplace_enabled` | true | |
| `solana_enabled` | true | Devnet only at RC1 |
| `maintenance_mode` | false | |
| `mainnet_enabled` | **false** | Dangerous — do not enable |
| `public_trading_enabled` | **false** | Dangerous — do not enable |
| `auto_confirm_matched_deposits` | false | Threshold in `app_settings` |

## Pre-launch validation checklist

1. All server variables present (the admin Overview tab warns when
   `solana_token_mints` is empty or treasury is missing).
2. Twilio Verify SID active; test SMS to a real Canadian number.
3. At least one row in `payment_providers` per accepted provider.
4. `launch_checklist` items marked `completed` per legal/compliance sign-off.
5. `mainnet_enabled`, `public_trading_enabled` confirmed `false`.

## How to add a new payment provider (signed adapter only)

The payment endpoint **must not** receive arbitrary native provider events. An
approved server-side adapter first verifies the provider's *native* webhook
signature, checks the settlement status with its API where applicable, maps the
event to the canonical schema below and re-signs the **exact raw JSON** sent to
this application.

1. Set the provider to `active` in `payment_providers` only after partner approval.
2. Configure `PAYMENT_WEBHOOK_SECRET_<PROVIDER>` in the **server runtime**.
   The provider name is uppercase with underscores, e.g.
   `PAYMENT_WEBHOOK_SECRET_INTERAC_BUSINESS`; secrets must be 32+ characters.
   Do not store the raw signing secret in a publicly readable provider config.
3. Have the trusted adapter POST to
   `https://canadatoken.ca/api/webhooks/payments/interac_business` **only after
   the site deployment and domain routing are independently verified**.
4. The canonical JSON must contain `event_id`, `event_type:
   "payment.confirmed"`, `reference` (the deposit's reference code),
   `amount` (a positive JSON number), and optional `payment_id` and
   `sender_email`.
5. The adapter sends `x-cct-timestamp` as Unix epoch **seconds**, and
   `x-cct-signature` as `sha256=<lowercase hex HMAC>`, where the MAC is
   `HMAC-SHA256(secret, timestamp + "." + rawBody)`.
6. The endpoint rejects malformed/unsigned/expired payloads and configured
   secrets shorter than 32 characters. Signed events are only ingested for
   active providers; unsigned requests cannot reach the privileged RPC.
7. **Apply** `20261014180000_payment_webhook_replay_protection.sql` before
   enabling an adapter. If it reports historical duplicates, stop and reconcile
   financial records; never automatically delete audit evidence.
8. Keep `auto_confirm_matched_deposits = false` until payment reconciliation,
   provider approvals, replay testing and required legal review are complete.

These headers are **CCT adapter conventions**, not Stripe, PayPal, Interac
or MoonPay native webhook signatures. Each external provider requires its own
verified adapter and any applicable contract or regulatory approval.

## GitHub / hosting status

GitHub is the source of truth; do not assume that a GitHub commit automatically
publishes the domain. This app currently has a Cloudflare-oriented TanStack
Start/Vite build. A MochaHost Node deployment requires a separately verified
Node-compatible server adapter and hosting configuration; uploading browser
files alone would break authenticated server functions. See
`docs/GITHUB_DEPLOYMENT.md`.

---

## GitHub pilot deployment configuration

Only after documented pilot approval, set the repository
variables `CCT_PILOT_DEPLOY_ENABLED=true` and
`CCT_PILOT_COMPLIANCE_APPROVED=true`.
Also provide the already-documented `CCT_VITE_SUPABASE_URL` and the
new mandatory `CCT_PILOT_URL` as the precise isolated
`https://...workers.dev` Worker URL (no trailing slash).
Configure `CCT_VITE_SUPABASE_PUBLISHABLE_KEY` as a GitHub secret and
Cloudflare deployment credentials as scoped secrets; never copy the
Supabase service-role key into a `VITE_` variable.

The workflow compares the post-deployment `/api/health` release SHA
against the exact GitHub commit. A passing HTTP/commit check is only
liveness, never proof of PSP, Supabase ledger or financial compliance.
