# Concurrent direct — Katapulk (2026-12-09, Taktak)

Portée : **une** place de marché concurrente directe où la diaspora paie en ligne des commerçants
privés cubains qui livrent à Cuba, ce qui est exactement le modèle CCT (paiement au Canada,
commerçants approuvés à Cuba). Comparaison de fonctionnalités publiques seulement ; aucune affirmation
sur leurs volumes réels, leur conformité ou leurs API privées. TropiPay (portefeuille + place de marché)
est traité plus bas ; Cuballama est en revue dans la PR #2 (autre agent).

## Ce que Katapulk fait (sources publiques)

- **Modèle commerçants privés** : depuis sa restructuration, Katapulk ne livre plus avec ses propres
  entrepôts ; des entrepreneurs privés cubains et des importateurs indépendants vendent et livrent par
  la plateforme (plus de 150 fournisseurs selon son communiqué d'août 2025). USA TODAY (juillet 2026)
  rapporte environ 2 000 foyers livrés par jour, d'après son fondateur.
- **Prix « au coût » + frais fixe** : le prix affiché est celui du fournisseur ; un seul frais de
  service fixe par commande (7,99 $ US annoncés), pas un pourcentage.
- **Logistique transparente** : livraison dans les 15 provinces, frais de livraison fixés par chaque
  magasin, **avis SMS/WhatsApp à chaque étape** de la commande.
- **Panier multi-magasins** : produits de plusieurs boutiques réglés en une seule transaction.
- **Canaux sans application** : commande par téléphone 24/7 et service WhatsApp.
- **Contexte de risque** : en 2026, des sanctions américaines visant des entités liées à GAESA ont fait
  fermer au moins une plateforme concurrente (Envioscuba). Le fondateur de Katapulk dit avoir retiré
  tout lien avec l'État cubain en confiant la livraison aux commerçants privés.

Sources : OnCubaNews, 2 août 2025, « Katapulk launches new online commerce model… » —
https://oncubanews.com/en/cuba/katapulk-launches-new-online-commerce-model-at-cost-price-transparent-and-no-surprises/ ;
USA TODAY, 1er juillet 2026, « Cuban 'Amazons' deliver 'absolutely essential' food during crisis » —
https://www.usatoday.com/story/news/world/2026/07/01/cuba-food-delivery-apps-crisis/90558232007/

## Comparaison avec CCT (code de `main`, vérifié le 2026-12-09)

| Capacité | Katapulk | CCT avant | CCT après cette PR |
| --- | --- | --- | --- |
| Commerçants privés approuvés | Oui | Oui (KYC, approbation admin) | Inchangé |
| Frais de livraison par commerçant | Oui | Oui (profil de livraison, PR #1) | Inchangé |
| **Suivi d'étapes après paiement** | Oui, à chaque étape | **Non** : rien ne fait passer une commande au-delà de `paid` | **Oui** : accepté → en préparation → en livraison → livré / échec, saisi par le commerçant propriétaire, visible du client, avis in-app à chaque étape |
| Avis SMS/WhatsApp | Oui | Non | Non (envoi externe : approbation de Matt + fournisseur requis) |
| Preuve de livraison (photo) | Mentionnée sur une page Facebook, non vérifiée à la source | Non | Non (stockage privé requis, B-01/B-02) |
| Panier multi-commerçants | Oui | Non (une commande = un commerçant) | Non (impact règlement par commerçant : à concevoir) |
| Frais de service fixe affiché | Oui | Page `/fees` ; revue « fail closed » sur taux/frais | Inchangé |
| Commande par téléphone | Oui | Non | Non |
| Lien gouvernemental / GAESA | Déclare aucun | Contrôles sanctions requis (porte légale) | Inchangé — porte ouverte |

## Ce que cette PR livre (écart n° 1)

Migration **non appliquée** `20261209090000_order_fulfillment_timeline.sql` : journal d'étapes en ajout
seul, lecture limitée au client, au commerçant et à l'admin, aucune écriture directe, RPC
`merchant_advance_order_stage` réservée au propriétaire d'un commerçant approuvé, commandes `paid`
seulement, étapes en avant seulement, clôture à « livré » ou « échec ». **Aucun effet financier** :
`orders.status`, soldes, journal, remboursements et règlements ne sont pas touchés. Test d'attaque T10
(avec preuve négative), test de source, frise client (`/orders/$orderId`) et contrôle commerçant
(`/merchant`).

## Écarts suivants (non faits, avec leur porte)

1. Avis SMS/WhatsApp par étape — envoi externe : oui de Matt + fournisseur approuvé (Twilio déjà
   présent dans le code, non autorisé).
2. Photo de preuve de livraison — stockage privé sur la cible Coolify (B-01/B-02).
3. Panier multi-commerçants — exige un découpage du règlement par commerçant ; conception à valider.
4. Frais de service fixe unique, affiché avant paiement — décision commerciale de Matt.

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
