import { createFileRoute } from "@tanstack/react-router";
import { SiteLayout } from "@/components/SiteLayout";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About — Canada Coin Token" },
      {
        name: "description",
        content:
          "Why we built CCT and CCPT: a controlled merchant utility token system bridging Canada and Cuba.",
      },
    ],
  }),
  component: About,
});

function About() {
  return (
    <SiteLayout>
      <article className="container mx-auto max-w-3xl px-4 py-16">
        <h1 className="text-4xl font-bold text-secondary">About Canada Coin Token</h1>
        <p className="mt-4 text-lg text-muted-foreground">
          Canada Coin Token (CCT) and Cuba Coin Peso Token (CCPT) are closed-loop utility tokens
          that let people in Canada send value to authorized merchants in Cuba — through legal,
          compliant channels.
        </p>

        <h2 className="mt-12 text-2xl font-bold text-secondary">Our mission</h2>
        <p className="mt-3 text-muted-foreground">
          Cross-border payments to Cuba are notoriously hard. We're building a transparent
          merchant-direct bridge so families and businesses can pay for real goods and services
          without resorting to grey-market intermediaries.
        </p>

        <h2 className="mt-12 text-2xl font-bold text-secondary">How CCT and CCPT work</h2>
        <ul className="mt-3 list-disc space-y-2 pl-6 text-muted-foreground">
          <li>
            <strong>CCT</strong> is purchased in Canada at fixed rates (1 CAD = 280 CCT, 1 USD = 310
            CCT, 1 EUR = 320 CCT).
          </li>
          <li>
            CCT can only be spent with <strong>authorized merchants</strong>. There is no cash-out
            in Canada.
          </li>
          <li>
            <strong>CCPT</strong> is the spending unit for the Cuba marketplace and is accepted only
            by approved Cuban merchants.
          </li>
          <li>
            Cuban merchant settlement happens only through licensed providers in line with Cuban
            law.
          </li>
        </ul>

        <h2 className="mt-12 text-2xl font-bold text-secondary">Compliance commitments</h2>
        <ul className="mt-3 list-disc space-y-2 pl-6 text-muted-foreground">
          <li>KYC required for all customers and merchants.</li>
          <li>FINTRAC-aligned recordkeeping and reporting.</li>
          <li>OFAC sanctions screening on every counterparty.</li>
          <li>No anonymous wallets, no public DEX trading at launch.</li>
        </ul>
      </article>
    </SiteLayout>
  );
}
