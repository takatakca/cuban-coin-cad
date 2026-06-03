import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteLayout } from "@/components/SiteLayout";
import { LegalDisclaimer } from "@/components/LegalDisclaimer";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ArrowRight, Coins, ShieldCheck, Store, Globe2 } from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Canada Coin Token — Canada–Cuba merchant payments" },
      { name: "description", content: "Buy CCT in Canada and spend with approved merchants in Cuba. Closed-loop utility tokens for cross-border payments." },
    ],
  }),
  component: Index,
});

function Index() {
  return (
    <SiteLayout>
      {/* Hero */}
      <section className="relative overflow-hidden" style={{ background: "var(--gradient-hero)" }}>
        <div className="container mx-auto px-4 py-24 text-center text-secondary-foreground">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/5 px-3 py-1 text-xs font-medium uppercase tracking-wider">
            <span className="h-2 w-2 rounded-full bg-primary" /> Built on Solana
          </span>
          <h1 className="mt-6 text-4xl font-bold leading-tight md:text-6xl">
            Send value from Canada to Cuba
            <br />
            <span className="text-primary-foreground" style={{ background: "var(--gradient-primary)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
              the merchant-direct way.
            </span>
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-lg opacity-90">
            Buy <strong>Canada Coin Token (CCT)</strong> in Canada and spend it with authorized merchants in Cuba via <strong>Cuba Coin Peso Token (CCPT)</strong>. No cash-out — only real merchant value.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Button size="lg" asChild>
              <Link to="/signup">
                Get started <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
            <Button size="lg" variant="outline" className="border-white/30 bg-white/5 text-secondary-foreground hover:bg-white/10" asChild>
              <Link to="/marketplace">Browse marketplace</Link>
            </Button>
          </div>
          <div className="mx-auto mt-12 grid max-w-3xl grid-cols-3 gap-4 text-center">
            <RateCard label="1 CAD" value="280 CCT" />
            <RateCard label="1 USD" value="310 CCT" />
            <RateCard label="1 EUR" value="320 CCT" />
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="container mx-auto px-4 py-20">
        <h2 className="text-center text-3xl font-bold text-secondary md:text-4xl">How it works</h2>
        <p className="mx-auto mt-3 max-w-2xl text-center text-muted-foreground">
          A closed-loop utility token system, not a public exchange. Designed for compliance from day one.
        </p>
        <div className="mt-12 grid gap-6 md:grid-cols-3">
          <Step n="1" title="Buy CCT in Canada" desc="Verify your account and purchase CCT using Interac e-Transfer at fixed rates." icon={<Coins />} />
          <Step n="2" title="Shop the marketplace" desc="Browse approved Canadian and Cuban merchants offering products and services." icon={<Store />} />
          <Step n="3" title="Pay merchants directly" desc="Spend CCT with merchants. CCPT settles to authorized merchants in Cuba via legal channels." icon={<Globe2 />} />
        </div>
      </section>

      {/* Trust */}
      <section className="bg-muted py-20">
        <div className="container mx-auto px-4">
          <div className="grid gap-8 md:grid-cols-3">
            <TrustCard
              icon={<ShieldCheck className="h-6 w-6" />}
              title="Compliance-first"
              body="KYC required. FINTRAC-aligned recordkeeping. OFAC sanctions screening on every transaction."
            />
            <TrustCard
              icon={<Coins className="h-6 w-6" />}
              title="Closed-loop tokens"
              body="No Canada cash-out. CCT spends only with approved merchants. CCPT redemption only via licensed Cuban channels."
            />
            <TrustCard
              icon={<Store className="h-6 w-6" />}
              title="Real merchants only"
              body="Every merchant is reviewed and approved. Customer funds back real goods and services, not speculation."
            />
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="container mx-auto px-4 py-20 text-center">
        <h2 className="text-3xl font-bold text-secondary md:text-4xl">Ready to get started?</h2>
        <p className="mt-3 text-muted-foreground">Create an account in minutes and start sending value where it matters.</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Button size="lg" asChild>
            <Link to="/signup">Create account</Link>
          </Button>
          <Button size="lg" variant="outline" asChild>
            <Link to="/about">Learn more</Link>
          </Button>
        </div>
      </section>
      <section className="container mx-auto px-4 py-8">
        <LegalDisclaimer />
      </section>
    </SiteLayout>
  );
}

function RateCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/5 px-4 py-3">
      <div className="text-xs uppercase opacity-70">{label}</div>
      <div className="text-xl font-bold">{value}</div>
    </div>
  );
}

function Step({ n, title, desc, icon }: { n: string; title: string; desc: string; icon: React.ReactNode }) {
  return (
    <Card className="p-6">
      <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary text-primary-foreground">{icon}</div>
      <div className="mt-4 text-xs font-bold uppercase tracking-wider text-primary">Step {n}</div>
      <h3 className="mt-1 text-xl font-bold text-secondary">{title}</h3>
      <p className="mt-2 text-sm text-muted-foreground">{desc}</p>
    </Card>
  );
}

function TrustCard({ icon, title, body }: { icon: React.ReactNode; title: string; body: string }) {
  return (
    <div className="rounded-xl bg-card p-6 shadow-sm">
      <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-accent text-secondary">{icon}</div>
      <h3 className="mt-4 text-lg font-bold text-secondary">{title}</h3>
      <p className="mt-2 text-sm text-muted-foreground">{body}</p>
    </div>
  );
}
