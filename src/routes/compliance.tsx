import { createFileRoute } from "@tanstack/react-router";
import { LegalPage } from "@/components/LegalPage";

export const Route = createFileRoute("/compliance")({
  head: () => ({
    meta: [
      { title: "Compliance — Canada Coin Token" },
      {
        name: "description",
        content: "Compliance program overview: KYC, sanctions, AML, and FINTRAC alignment.",
      },
    ],
  }),
  component: () => (
    <LegalPage title="Compliance Program" updated="2026-06-03">
      <h2>Closed-loop design</h2>
      <p>
        The Platform is designed as a closed-loop merchant utility system. CCT and CCPT are not
        transferable peer-to-peer, are not publicly traded, and Canada users cannot cash out.
      </p>

      <h2>KYC</h2>
      <p>
        All users complete identity verification before transacting. Higher transaction thresholds
        require enhanced verification. Merchant onboarding includes business and beneficial-owner
        verification.
      </p>

      <h2>Sanctions and AML</h2>
      <p>
        The Platform screens users, merchants, and counterparties against applicable sanctions
        lists. Transactions involving sanctioned parties are blocked. Cuba-related activity is
        subject to additional legal review.
      </p>

      <h2>FINTRAC alignment</h2>
      <p>
        Record-keeping, threshold reporting, suspicious-transaction reporting, and retention periods
        are designed to align with FINTRAC requirements. Final MSB classification is subject to
        regulatory review.
      </p>

      <h2>Fraud prevention</h2>
      <p>
        The Platform logs fraud events, monitors deposit reconciliation, and may freeze or refund
        transactions that fail compliance checks.
      </p>

      <h2>Audit and retention</h2>
      <p>
        Admin actions, deposit confirmations, settlements, refunds, disputes, and compliance reviews
        are written to an immutable audit log. Financial and compliance records are retained for
        legally required periods and cannot be deleted on user request.
      </p>
    </LegalPage>
  ),
});
