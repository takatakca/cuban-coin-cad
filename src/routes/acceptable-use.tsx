import { createFileRoute } from "@tanstack/react-router";
import { LegalPage } from "@/components/LegalPage";

export const Route = createFileRoute("/acceptable-use")({
  head: () => ({
    meta: [
      { title: "Acceptable Use Policy — Canada Coin Token" },
      {
        name: "description",
        content: "Prohibited uses and acceptable conduct on the Canada Coin Token platform.",
      },
    ],
  }),
  component: () => (
    <LegalPage title="Acceptable Use Policy" updated="2026-06-03">
      <h2>Prohibited activities</h2>
      <ul>
        <li>Money laundering, terrorist financing, or sanctions evasion</li>
        <li>Sale of illegal goods or services</li>
        <li>Unlicensed financial services, securities, or gambling</li>
        <li>
          Use by sanctioned persons or in sanctioned jurisdictions outside legally authorized
          pathways
        </li>
        <li>Fraud, account takeover, synthetic identities, or false KYC documents</li>
        <li>
          Attempted peer-to-peer transfer, resale, or cash-out of CCT/CCPT outside the closed loop
        </li>
        <li>Circumventing platform limits, freezes, or compliance reviews</li>
        <li>Abuse of refunds, disputes, or chargebacks</li>
      </ul>

      <h2>Enforcement</h2>
      <p>
        Violations may result in transaction reversal, account suspension, balance freeze, reporting
        to regulators or law enforcement, and permanent ban.
      </p>
    </LegalPage>
  ),
});
