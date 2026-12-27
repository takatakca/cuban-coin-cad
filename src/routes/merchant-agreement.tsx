import { createFileRoute } from "@tanstack/react-router";
import { LegalPage } from "@/components/LegalPage";

export const Route = createFileRoute("/merchant-agreement")({
  head: () => ({
    meta: [
      { title: "Merchant Agreement — Canada Coin Token" },
      {
        name: "description",
        content: "Merchant agreement for approved sellers on the Canada Coin Token platform.",
      },
    ],
  }),
  component: () => (
    <LegalPage title="Merchant Agreement" updated="2026-06-03">
      <h2>Eligibility</h2>
      <p>
        Merchants must be approved by the Platform after onboarding due diligence, including
        business verification, beneficial-owner identification, and sanctions screening.
      </p>

      <h2>Acceptable goods and services</h2>
      <p>
        Merchants may only accept CCT/CCPT for lawful goods and services that are not prohibited
        under the Acceptable Use Policy or applicable sanctions, export control, and
        consumer-protection laws.
      </p>

      <h2>Settlement</h2>
      <ul>
        <li>
          Settlements are processed through admin-reviewed batches; there is no automatic Cuba
          cash-out.
        </li>
        <li>Cuba-based merchants may only request settlement via legally authorized channels.</li>
        <li>
          The Platform may hold, delay, reduce, or reject settlements for compliance, fraud,
          dispute, or risk reasons.
        </li>
      </ul>

      <h2>Refunds and disputes</h2>
      <p>
        Merchants must respond to customer disputes in good faith. Approved refunds debit the
        merchant balance. Repeated disputes may trigger higher risk classification or suspension.
      </p>

      <h2>Fees</h2>
      <p>
        Platform fees, settlement fees, and FX costs are disclosed on the Fees page and may be
        updated with notice.
      </p>

      <h2>Suspension and termination</h2>
      <p>
        The Platform may suspend or terminate merchant access for breach of this agreement,
        compliance findings, sanctions concerns, or risk thresholds.
      </p>
    </LegalPage>
  ),
});
