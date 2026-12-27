import { createFileRoute } from "@tanstack/react-router";
import { LegalPage } from "@/components/LegalPage";

export const Route = createFileRoute("/terms")({
  head: () => ({
    meta: [
      { title: "Terms of Service — Canada Coin Token" },
      {
        name: "description",
        content:
          "Terms of service for the Canada Coin Token closed-loop merchant utility platform.",
      },
    ],
  }),
  component: () => (
    <LegalPage title="Terms of Service" updated="2026-06-03">
      <h2>1. Nature of the platform</h2>
      <p>
        Canada Coin Token (the "Platform") operates a closed-loop merchant utility system. CCT and
        CCPT are utility credits redeemable only with approved merchants on the Platform. They are
        not investments, securities, currencies, or guaranteed-value instruments.
      </p>

      <h2>2. No cash-out for Canada users</h2>
      <p>
        Canada-resident users cannot redeem CCT or CCPT for fiat currency. Credits may only be used
        to purchase goods or services from approved merchants, subject to compliance review.
      </p>

      <h2>3. Merchant settlements</h2>
      <p>
        All merchant settlements are subject to compliance review, risk assessment, and applicable
        legal limits. Cuba-related settlements require explicit legal authorization and may be
        subject to additional restrictions.
      </p>

      <h2>4. Account controls</h2>
      <p>
        We may freeze, restrict, or close accounts; reject or refund transactions; and request
        additional verification at any time for compliance, security, sanctions, or fraud-prevention
        reasons.
      </p>

      <h2>5. Devnet / experimental features</h2>
      <p>
        Any Solana blockchain functionality is currently provided on Solana devnet for testing
        purposes only and has no real-world value. Mainnet operation is not enabled and will not be
        enabled without separate legal approval.
      </p>

      <h2>6. No investment promise</h2>
      <p>
        Nothing on the Platform constitutes investment advice or a promise of return. Token balances
        may be adjusted, reversed, or invalidated due to errors, fraud, or compliance findings.
      </p>

      <h2>7. Compliance program</h2>
      <p>
        The Platform is designed to align with FINTRAC record-keeping requirements and applicable
        sanctions regimes. Final regulatory classification is subject to legal review.
      </p>

      <h2>8. Changes</h2>
      <p>
        We may update these Terms. Continued use of the Platform constitutes acceptance of the
        updated Terms.
      </p>
    </LegalPage>
  ),
});
