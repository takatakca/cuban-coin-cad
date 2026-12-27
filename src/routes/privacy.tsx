import { createFileRoute } from "@tanstack/react-router";
import { LegalPage } from "@/components/LegalPage";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "Privacy Policy — Canada Coin Token" },
      {
        name: "description",
        content: "How Canada Coin Token collects, uses, and protects personal information.",
      },
    ],
  }),
  component: () => (
    <LegalPage title="Privacy Policy" updated="2026-06-03">
      <h2>Information we collect</h2>
      <ul>
        <li>Identity and KYC information (name, DOB, address, ID documents)</li>
        <li>Contact details (email, phone)</li>
        <li>Transaction records (deposits, purchases, settlements)</li>
        <li>Device, IP, and security-event metadata for fraud prevention</li>
      </ul>

      <h2>How we use it</h2>
      <ul>
        <li>To operate the closed-loop merchant utility platform</li>
        <li>To meet FINTRAC, sanctions, and AML obligations</li>
        <li>To detect fraud, abuse, and unauthorized access</li>
        <li>To respond to lawful requests from regulators or law enforcement</li>
      </ul>

      <h2>Retention</h2>
      <p>
        Financial and compliance records are retained for the periods required by applicable law
        (typically 5+ years for FINTRAC-aligned records). These records cannot be deleted on
        request.
      </p>

      <h2>Sharing</h2>
      <p>
        We share data with KYC, sanctions, payment, and infrastructure providers strictly to operate
        the Platform; with regulators and law enforcement as required; and with merchants only as
        needed to process a specific transaction.
      </p>

      <h2>Your rights</h2>
      <p>
        You may request access to or correction of your personal information, subject to legal
        retention requirements. Contact privacy@canadatoken.ca.
      </p>
    </LegalPage>
  ),
});
