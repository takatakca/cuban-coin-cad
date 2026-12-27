import { createFileRoute } from "@tanstack/react-router";
import { LegalPage } from "@/components/LegalPage";

export const Route = createFileRoute("/fees")({
  head: () => ({
    meta: [
      { title: "Fees — Canada Coin Token" },
      { name: "description", content: "Platform fees, settlement fees, and FX costs." },
    ],
  }),
  component: () => (
    <LegalPage title="Fees" updated="2026-06-03">
      <h2>Deposit fees</h2>
      <p>
        Interac e-Transfer deposits in CAD are currently processed without a platform deposit fee.
        Payment-provider charges may apply.
      </p>

      <h2>Conversion fees</h2>
      <p>
        CCT → CCPT conversion uses the active exchange rate published in the platform. A spread may
        be applied; the effective rate is shown before you confirm.
      </p>

      <h2>Marketplace fees</h2>
      <p>
        The Platform may charge merchants a percentage-based fee per completed purchase. Customers
        pay the price listed by the merchant.
      </p>

      <h2>Settlement fees</h2>
      <p>
        Merchant settlements may incur a fixed and/or percentage-based fee depending on destination
        channel. Cuba-authorized provider channels may incur additional partner fees.
      </p>

      <h2>Refunds and disputes</h2>
      <p>
        Approved refunds are not charged a platform fee. Excessive dispute rates may move a merchant
        into a higher risk tier with adjusted fees.
      </p>

      <h2>Changes</h2>
      <p>
        Fees may change with notice. The current fee schedule on this page supersedes prior
        versions.
      </p>
    </LegalPage>
  ),
});
