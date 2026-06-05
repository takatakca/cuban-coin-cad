# Environment Setup — Canada Coin Token

This document lists every environment variable required to run the platform
and how to source each one. Set them in the Lovable Cloud project (server)
and Vite (client) environments respectively.

## Server (runtime)

| Variable | Purpose | Source |
| --- | --- | --- |
| `SUPABASE_URL` | Server-side Supabase URL | Lovable Cloud (auto) |
| `SUPABASE_PUBLISHABLE_KEY` | Used by auth-middleware RLS client | Lovable Cloud (auto) |
| `SUPABASE_SERVICE_ROLE_KEY` | Admin client; bypasses RLS | Lovable Cloud (auto) |
| `TWILIO_ACCOUNT_SID` | Twilio account | Twilio console |
| `TWILIO_AUTH_TOKEN` | Twilio auth | Twilio console |
| `TWILIO_VERIFY_SERVICE_SID` | OTP verify service | Twilio Verify |
| `SOLANA_TREASURY_PUBLIC_KEY` | Devnet treasury wallet | Solana CLI (`solana-keygen new`) |
| `<PROVIDER>_WEBHOOK_SECRET` | Per-provider HMAC secret | Payment provider |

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

## How to add a new payment provider

1. Insert a row in `payment_providers` with `provider_name`, `status =
   'enabled'`, and `config.webhook_secret`.
2. Add the matching `<PROVIDER>_WEBHOOK_SECRET` server env var if you
   prefer environment-based secrets over config-stored ones.
3. Configure the provider dashboard to POST to
   `https://project--<id>.lovable.app/api/webhooks/payments/<provider_name>`.
4. Send a test signed payload; confirm a row appears in
   `payment_webhook_events`.
