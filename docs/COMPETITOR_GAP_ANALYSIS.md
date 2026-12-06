## Implementation status — 2026-12-06

The fulfillment transparency feature described above is merged into `main` in commit `c4b69d0358b8a3321fe27af65bd836b877cae246`. It remains source code only until the approved Coolify PostgreSQL migration and production release are completed. Gift cards/top-ups and the other roadmap items remain unimplemented provider-dependent work.


# Competitive gap review — TropiPay (2026-12-06)

Scope: one direct Cuba-oriented wallet + marketplace competitor, **TropiPay**. This is a public-feature comparison, not a claim about private APIs, fees, uptime, legal authorization or merchant coverage.

## Verified competitor capabilities

TropiPay's own marketplace article describes:
- An electronic wallet used to hold funds and pay within its marketplace.
- Marketplace categories spanning food and drink, accommodation/tourism, grocery/market deliveries, gift cards and Cuban mobile/internet top-ups.
- Merchant-specific delivery terms surfaced to customers: minimum purchase, delivery regions, delivery timeframes and delivery fee.
- A support channel and customer-specific terms for marketplace merchants.

Its recharge terms state that TropiPay acts as an intermediary through providers for Cubacel/Nauta recharges, and describe cancellation/blocking for suspected fraud plus refund to a TropiPay account if a recharge fails.

Sources:
- TropiPay, Marketplace: https://blog.tropipay.com/marketplace-tropipay/
- TropiPay, Cubacel/Nauta recharge terms: https://www.tropipay.com/terms-recharges

## CCT comparison

Already present in this repository: customer wallets and CCT/CCPT balances, approved-merchant marketplace, merchant storefronts, product listings, category/search UI, checkout/order history, dispute/refund workflow, merchant settlement controls, QR/Solana Pay source flows (devnet only). These are code features, not evidence of production operation.

**Gap closed in this branch:** merchant-specific fulfillment transparency. Added `merchant_fulfillment_profiles` with minimum order amount, delivery fee, allowed fulfillment modes, service regions and estimated fulfillment window. Owners can maintain their own details in the merchant dashboard; public storefronts display them only for approved merchants. Database RLS permits owner writes and public reads only for approved merchants. These fields are informational and do not trigger a payment, payout or delivery.

## Next useful differentiators (not enabled without a real provider)

1. **Gift cards and mobile top-ups:** provider-backed catalogue and fulfillment adapter with signed status callbacks, idempotency, refunds and explicit country/product availability. Do not fabricate inventory or accept money before a contracted supplier and legal clearance exist.
2. **Merchant order status timeline:** accepted → preparing → ready → dispatched → delivered, with timestamps and customer notifications. Keep status transitions server-authorized and auditable; do not infer delivery from a payment event.
3. **Merchant payment request links:** hosted, expiring checkout intents that resolve to an approved merchant/product/amount and use the same database checkout RPC and risk/KYC checks as the marketplace. No arbitrary amount credit or external PSP link until a provider is approved.
4. **Transparent fees and FX quote receipt:** disclose rate, fees, quote expiry, token received and merchant redemption rules before confirmation; persist immutable quote evidence.

## Release and legal boundaries

- Cuba's Official Gazette, Extraordinary No. 32 (2026) states that Cuban natural/legal persons selling goods/services through electronic-commerce platforms with payments in/from abroad require BCC authorization; it also requires commercial registration, platform/app registration, consumer protection, contracts, data protection and tax/statistical transparency. No Cuba merchant/payment flow should be activated until counsel and the competent authorities confirm the exact approvals applicable to this product.
- Global Affairs Canada's Cuba travel advice says Visa and Mastercard credit/debit cards cease to be accepted in Cuba from 2026-06-06; users should not be promised that a Canadian card will work locally. It advises cash and authorized exchange channels.
- The current application still has an unresolved database/runtime choice, no verified Coolify production database, no provider-native payment adapter, and no verified live deployment. The competitor feature added here is source code only until the database migration, build and approved live release are completed.

— Taktak, 2026-12-06
