# Canada Cuba Connect

(Gmail)(Files)(Files)(Files)(Files)(Files)(Files)(Files)(Files)(Files)(Files)(Files)

Below is the clean build direction for CANADA COIN TOKEN CA based on the project context I found.

CANADA COIN TOKEN CA — build direction

Your project already has these core pieces:

Project names

Canada Coin Token — CCT

Cuba Coin Peso Token — CCPT

Website: canadatoken.ca

Blockchain: Solana

Mission: Canada ↔ Cuba merchant/payment bridge

Marketplace: people in Canada buy coins, then spend with approved merchants, especially in Cuba.

Existing project rules

Canada Coin / CCT: spendable only with authorized Canadian merchants, no Canada cash-out.

Cuba Coin / CCPT: spendable with authorized Cuban merchants, with possible conversion to Cuban pesos only through approved/legal channels.

Existing fixed rates:

1 CAD = 280 CCT

1 USD = 310 CCT

1 EUR = 320 CCT

Important correction before building

Do not launch this first as a free-trading meme coin on Raydium/Jupiter if the goal is merchant payments in Cuba.

Build it first as a controlled merchant utility token / closed-loop voucher token on Solana. That keeps the business model closer to: “buy credit, spend with approved merchants,” instead of accidentally becoming an unregistered crypto exchange or investment product.

Solana supports SPL tokens using a mint account, token accounts, mint authority, and token metadata; this is the right technical base for CCT / CCPT. (Solana)
For merchant controls, Solana Token Extensions also support Transfer Hooks, which can run custom logic on every transfer, including allowlists, transfer restrictions, custom fees, or merchant-only payment rules. (Solana)

Recommended structure

1. Token model

Use two tokens:

CCT — Canada Coin Token

Purchased in Canada.

Used as platform balance / merchant credit.

No Canada cash-out.

Used for Canadian merchant purchases or conversion path into CCPT.

CCPT — Cuba Coin Peso Token

Used for Cuba marketplace spending.

Accepted by approved Cuban merchants.

Merchant redemption must follow Cuban law and be handled only through authorized merchants / providers.

Cuba is sensitive: recent reporting says Cuba authorized only a limited group of companies to use crypto for international payments, and operations must go through BCC-licensed virtual asset service providers; this is not a general open authorization for every merchant. (EFE Noticias)

2. Canada purchase flow

User in Canada buys CCT using:

Credit card / debit card

Use a regulated fiat-to-crypto/onramp provider, not a homemade credit-card-to-token flow. Stripe’s crypto onramp handles KYC, fraud, sanctions screening, and merchant-of-record responsibilities, but its docs currently list geographic availability as US and EU countries, so Canada availability must be confirmed before using it. (Stripe Docs)
MoonPay Ramps is another possible onramp/offramp integration with cards, bank transfers, Apple Pay / Google Pay, KYC, fraud protection, and compliance built in. (MoonPay)

PayPal

PayPal is risky for this unless approved first. PayPal Canada’s Acceptable Use Policy says digital currency / cryptocurrency and marketplaces require pre-approval. (PayPal)
So the build should include PayPal as disabled until PayPal pre-approval is granted.

Email transfer / Interac e-Transfer

This is the cleanest Canadian payment route. Interac e-Transfer Business Request Money supports payment collection from a website, app, QR code, or invoice, and is available to Canadian merchants through participating financial institutions. (Interac Corp.)
Interac e-Transfer for Business also supports Request Money, Bulk Payments, Autodeposit, real-time confirmation, and higher limits depending on the financial institution. (Interac Corp.)

3. Marketplace flow

The marketplace should work like this:

Customer signs up in Canada.

Customer verifies phone/email with Twilio OTP.

Customer completes KYC when required.

Customer buys CCT using Interac, card/onramp, or approved PayPal.

CCT appears in app wallet.

Customer shops in the Cuba marketplace.

At checkout, app converts CCT → CCPT internally or via on-chain swap only if legally approved.

Merchant receives CCPT or receives a merchant settlement record.

Merchant can redeem only through approved Cuban/BCC-compliant process.

Admin dashboard tracks all payments, merchant balances, orders, KYC, refunds, suspicious activity, and settlement reports.

4. Compliance must be built from day one

Because this touches crypto, fiat payments, merchant payments, and cross-border Cuba activity, do not build it anonymously.

In Canada, FINTRAC says dealing in virtual currency includes exchanging funds for virtual currency, virtual currency for funds, or transferring virtual currency at a client’s request. MSBs have obligations around registration, client identification, record keeping, reporting, and travel rule requirements. (FINTRAC)

If the platform becomes a crypto trading platform, Canadian securities rules may apply; CSA/CIRO have said crypto trading platforms that facilitate trading in crypto assets or related contracts are expected to comply with Canadian securities laws and registration expectations. (BCSC)

If the platform performs retail payment functions in Canada, Bank of Canada PSP registration may also apply under the Retail Payment Activities Act. The Bank says PSPs that meet the criteria must register before performing retail payment activities. (Bank of Canada)

Because Cuba is subject to sanctions, especially involving U.S. persons, U.S. payment processors, U.S. infrastructure, or U.S.-connected services, the app must include sanctions screening and avoid sanctioned entities. OFAC maintains current Cuba sanctions guidance and has recent 2026 Cuba actions listed. (OFAC)

Build phases

Phase 1 — MVP, safest version

Build a closed-loop marketplace wallet, not a public exchange.

Features:

User registration

Email/phone verification

Canadian purchase page

Interac manual/automated deposit tracking

CCT internal ledger

Merchant directory

Cuba marketplace products/services

Checkout using CCT

Merchant balance dashboard

Admin approval of merchants

Full transaction logs

Suspicious activity flags

Refund system

No public trading

No anonymous wallet-only use

Phase 2 — Solana token integration

Add real Solana token layer:

Create CCT SPL/Token-2022 mint.

Create CCPT SPL/Token-2022 mint.

Add metadata.

Use multisig mint authority.

Use Transfer Hook or app-level whitelist to restrict transfers.

Add Phantom wallet connection.

Add Solana Pay QR merchant payments.

Keep merchant allowlist enforced.

Solana Pay supports QR-code payment flows and transaction requests, which are useful for merchant checkout and server-side business logic. (Launch)

Phase 3 — regulated on/off-ramp

Add:

KYC provider

Sanctions screening

FINTRAC/MSB review

PSP review

PayPal approval request

Onramp provider approval

Cuban merchant legal verification

BCC-authorized VASP pathway for merchant settlement

Phase 4 — optional public crypto expansion

Only after legal review:

Raydium pool

Jupiter routing

Birdeye listing

Token registry

Public liquidity

Airdrop campaign

Do not do Phase 4 first.

MASTER PROMPT TO SEND TO YOUR DEVELOPER / LOVABLE

Build CANADA COIN TOKEN CA, a Solana-powered Canada-to-Cuba merchant marketplace and closed-loop token payment platform.

Brand:
- Project name: Canada Coin Token CA
- Tokens: Canada Coin Token (CCT) and Cuba Coin Peso Token (CCPT)
- Website: canadatoken.ca
- Style: professional fintech + Canadian/Cuban marketplace, not cheap meme-only design.

Core concept:
Customers in Canada purchase CCT using approved payment methods, then spend CCT/CCPT with authorized merchants in Cuba through a marketplace. This must launch first as a controlled merchant utility token / closed-loop voucher system, not as a public crypto exchange.

Existing conversion rates:
- 1 CAD = 280 CCT
- 1 USD = 310 CCT
- 1 EUR = 320 CCT

Important business rules:
- CCT can be spent only with authorized merchants.
- CCT has no Canada cash-out.
- CCPT can be spent with authorized Cuban merchants.
- Cuban merchant redemption/cash-out must only happen through approved/legal Cuban channels and licensed providers.
- No anonymous buying.
- No sanctioned merchants.
- No PayPal crypto payments unless PayPal approval is obtained.
- No public Raydium/Jupiter trading in MVP.

Tech stack:
- Frontend: React / Next.js or Vite React
- Backend: Node.js API
- Database: Supabase/Postgres
- Auth: email + phone verification
- OTP: Twilio
- Support chat: Tidio
- Billing/admin integration: UpMind if needed
- Blockchain: Solana
- Wallet support: custodial app wallet first, Phantom wallet optional
- Payments: Interac e-Transfer Business Request Money first, card/onramp provider second, PayPal disabled until approved
- Hosting: MochaHost-compatible Node.js deployment

Main modules:
1. Public landing page
2. User dashboard
3. Buy CCT page
4. Wallet/balance page
5. Cuba marketplace
6. Merchant profile pages
7. Product/service listings
8. Checkout with CCT/CCPT
9. Merchant dashboard
10. Admin dashboard
11. Compliance/KYC dashboard
12. Transaction ledger
13. Refund/dispute system
14. Solana token management panel
15. Reports/export system

User roles:
- Customer
- Merchant
- Admin
- Compliance admin
- Support agent

MVP payment flow:
1. Customer creates account.
2. Customer verifies phone/email.
3. Customer chooses amount in CAD.
4. System calculates CCT using 1 CAD = 280 CCT.
5. Customer pays by Interac e-Transfer Business Request Money or manual e-transfer confirmation.
6. Admin/payment webhook confirms funds.
7. CCT balance is credited in internal ledger.
8. Customer buys products/services in Cuba marketplace.
9. Merchant receives order and merchant balance.
10. Admin can approve settlement only for authorized merchants.

Solana Phase:
- Create CCT as Solana SPL/Token-2022 token.
- Create CCPT as Solana SPL/Token-2022 token.
- Use metadata URI.
- Use multisig admin wallet.
- Add Transfer Hook or app-level allowlist so only approved users/merchants can receive or spend.
- Add Solana Pay QR for merchant checkout.
- Add Phantom wallet connection.
- Keep internal ledger synced with on-chain events.
- Do not open public DEX trading in MVP.

Admin dashboard requirements:
- Approve/reject users
- Approve/reject merchants
- Set merchant country and allowed redemption type
- View KYC status
- View wallet balances
- View fiat deposits
- View Solana transactions
- Freeze suspicious account
- Refund order
- Export CSV reports
- Merchant settlement queue
- Sanctions/compliance notes
- Audit log for every admin action

Compliance requirements:
- KYC levels
- AML flags
- Sanctions screening
- FINTRAC/MSB-ready records
- Transaction history
- Source of funds notes for larger purchases
- Large transaction review
- Merchant due diligence
- No Cuba merchant cash-out unless legally approved
- Full audit trail

Database tables:
- users
- user_profiles
- kyc_cases
- wallets
- wallet_balances
- fiat_deposits
- token_transactions
- solana_transactions
- merchants
- merchant_documents
- merchant_wallets
- products
- orders
- order_items
- settlements
- refunds
- compliance_flags
- admin_audit_logs
- exchange_rates
- payment_methods
- support_tickets

Build priority:
1. Marketplace + internal CCT ledger
2. Interac payment confirmation flow
3. Merchant dashboard
4. Admin compliance dashboard
5. Solana devnet token integration
6. Solana Pay QR checkout
7. Onramp provider integration
8. PayPal only after approval
9. Mainnet deployment after legal review

Security:
- Never expose private keys.
- Use environment variables.
- Use webhook signature verification.
- Use role-based access control.
- Use encrypted sensitive data.
- Use admin audit logs.
- Use rate limiting.
- Use transaction idempotency.
- Use two-factor authentication for admins.

Deliverables:
- Full working marketplace app
- Admin dashboard
- Merchant dashboard
- User wallet dashboard
- Devnet Solana token demo
- Deployment guide for MochaHost Node.js
- Environment variable list
- Database schema
- Testing checklist
- Compliance checklist


My recommended next move

Build MVP internal ledger + marketplace first, then attach Solana devnet. That gives you something real to test with merchants before spending money or legal risk on mainnet/token liquidity.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/aebfefee-9b70-4605-b3c4-563ffbcf6d36).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
