import { createFileRoute } from "@tanstack/react-router";
import { LegalPage } from "@/components/LegalPage";

export const Route = createFileRoute("/risk-disclosure")({
  head: () => ({
    meta: [
      { title: "Risk Disclosure — Canada Coin Token" },
      {
        name: "description",
        content: "Material risks of using the Canada Coin Token closed-loop platform.",
      },
    ],
  }),
  component: () => (
    <LegalPage title="Risk Disclosure" updated="2026-06-03">
      <h2>Closed-loop credits, not investments</h2>
      <p>
        CCT and CCPT are utility credits. They are not investments. They are not securities. They
        have no guaranteed market value and are not traded on public exchanges.
      </p>

      <h2>No cash-out for Canada users</h2>
      <p>
        Canada-resident users cannot convert CCT or CCPT back into fiat currency. Credits are
        spendable only with approved merchants.
      </p>

      <h2>Merchant settlement risk</h2>
      <p>
        Merchant settlement is subject to compliance review, holds, rejection, and reversal.
        Cuba-related settlements require legal authorization and may be delayed or unavailable.
      </p>

      <h2>Compliance freezes</h2>
      <p>
        Accounts, balances, deposits, and transactions may be frozen, rejected, or refunded for
        sanctions, fraud, AML, or security reasons. You may lose access to funds during compliance
        review.
      </p>

      <h2>Devnet blockchain features</h2>
      <p>
        Solana-related features operate on devnet for testing only. Devnet tokens have no value.
        Mainnet operation is not enabled.
      </p>

      <h2>Operational risk</h2>
      <p>
        Software bugs, third-party outages (payment processors, identity providers, blockchain
        networks), and security incidents may delay or interrupt service.
      </p>

      <h2>No advice</h2>
      <p>
        Nothing on the Platform is financial, legal, or tax advice. Consult qualified professionals.
      </p>
    </LegalPage>
  ),
});
