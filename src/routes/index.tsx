import { createFileRoute, Link } from "@tanstack/react-router";
import { SiteLayout } from "@/components/SiteLayout";
import { LegalDisclaimer } from "@/components/LegalDisclaimer";
import { Button } from "@/components/ui/button";
import { Reveal } from "@/components/home/Reveal";
import { RateStrip } from "@/components/home/RateStrip";
import { CorridorMap } from "@/components/home/CorridorMap";
import { MarketplacePreview } from "@/components/home/MarketplacePreview";
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Building2,
  Coins,
  FileCheck2,
  Globe2,
  Lock,
  QrCode,
  ShieldCheck,
  Store,
  Wallet,
} from "lucide-react";

const OG_IMAGE =
  "https://pub-bb2e103a32db4e198524a2e9ed8f35b4.r2.dev/b7965b6b-0a9f-4735-8e1a-35c16a42187b/id-preview-c7182deb--aebfefee-9b70-4605-b3c4-563ffbcf6d36.lovable.app-1780291994947.png";

const TITLE = "Canada Coin Token — merchant-direct value from Canada to Cuba";
const DESCRIPTION =
  "Buy CCT in Canada and spend with approved merchants in Cuba through CCPT. A closed-loop, compliance-first utility token corridor — no cash-out, no speculation.";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { property: "og:image", content: OG_IMAGE },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: TITLE },
      { name: "twitter:description", content: DESCRIPTION },
      { name: "twitter:image", content: OG_IMAGE },
    ],
  }),
  component: Index,
});

function Index() {
  return (
    <SiteLayout>
      <Hero />
      <RateStrip />
      <HowItWorks />
      <Marketplace />
      <TrustCenter />
      <Rails />
      <Pilot />
      <FinalCta />
      <section className="container mx-auto px-4 pb-16">
        <LegalDisclaimer />
      </section>
    </SiteLayout>
  );
}

/* ------------------------------------------------------------------ */

function Hero() {
  return (
    <section className="cc-grain relative overflow-hidden bg-navy text-secondary-foreground">
      <div
        aria-hidden
        className="cc-drift pointer-events-none absolute -right-40 -top-40 h-[36rem] w-[36rem] rounded-full opacity-40 blur-3xl"
        style={{ background: "radial-gradient(circle, var(--maple), transparent 65%)" }}
      />
      <div
        aria-hidden
        className="cc-drift pointer-events-none absolute -bottom-52 -left-32 h-[30rem] w-[30rem] rounded-full opacity-25 blur-3xl"
        style={{ background: "radial-gradient(circle, var(--havana), transparent 65%)", animationDelay: "-6s" }}
      />

      <div className="container relative mx-auto grid items-center gap-14 px-4 py-20 md:py-28 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:py-32">
        <div className="min-w-0">
          <Reveal>
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.2em]">
              <span className="h-1.5 w-1.5 rounded-full bg-primary cc-pulse-soft" />
              Invite-only pilot · Solana devnet
            </span>
          </Reveal>

          <Reveal delay={90}>
            <h1 className="mt-7 text-[clamp(2.5rem,7vw,4.75rem)] font-extrabold leading-[0.98] tracking-tight">
              Value that lands
              <br />
              <span className="font-display font-normal italic text-[1.06em] text-primary">
                where it&apos;s needed.
              </span>
            </h1>
          </Reveal>

          <Reveal delay={160}>
            <p className="mt-6 max-w-xl text-base leading-relaxed opacity-80 md:text-lg">
              Buy <strong className="font-semibold">Canada Coin Token (CCT)</strong> in Canada. Spend it with
              approved merchants in Cuba through <strong className="font-semibold">Cuba Coin Peso Token (CCPT)</strong>.
              No cash-out, no trading desk — only real goods and services.
            </p>
          </Reveal>

          <Reveal delay={230}>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <Button size="lg" className="h-12 px-6 text-base" asChild>
                <Link to="/signup">
                  Request pilot access <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="h-12 border-white/25 bg-white/5 px-6 text-base text-secondary-foreground hover:bg-white/10"
                asChild
              >
                <Link to="/marketplace" search={{ q: undefined }}>Browse marketplace</Link>
              </Button>
            </div>
          </Reveal>

          <Reveal delay={300}>
            <dl className="mt-12 grid max-w-lg grid-cols-3 gap-6 border-t border-white/10 pt-6">
              {[
                ["KYC", "Required for every buyer"],
                ["FINTRAC", "Aligned recordkeeping"],
                ["Closed-loop", "Merchant redemption only"],
              ].map(([k, v]) => (
                <div key={k} className="min-w-0">
                  <dt className="truncate text-sm font-bold">{k}</dt>
                  <dd className="mt-1 text-xs leading-snug opacity-65">{v}</dd>
                </div>
              ))}
            </dl>
          </Reveal>
        </div>

        <Reveal delay={200} className="min-w-0">
          <div className="cc-hairline relative rounded-3xl border border-white/10 bg-white/5 p-5 backdrop-blur-sm sm:p-7">
            <CorridorMap className="w-full text-secondary-foreground" />
            <div className="mt-5 grid gap-3 sm:grid-cols-3">
              {[
                { icon: <Coins className="h-4 w-4" />, label: "Fund", note: "Interac e-Transfer" },
                { icon: <QrCode className="h-4 w-4" />, label: "Pay", note: "Solana Pay QR" },
                { icon: <Store className="h-4 w-4" />, label: "Settle", note: "Approved merchant" },
              ].map((s) => (
                <div key={s.label} className="rounded-xl border border-white/10 bg-white/5 px-3 py-3">
                  <div className="flex items-center gap-2 text-primary">{s.icon}</div>
                  <div className="mt-2 text-sm font-bold">{s.label}</div>
                  <div className="text-[11px] opacity-65">{s.note}</div>
                </div>
              ))}
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */

function SectionHead({
  eyebrow,
  title,
  lede,
  align = "left",
}: {
  eyebrow: string;
  title: string;
  lede?: string;
  align?: "left" | "center";
}) {
  return (
    <Reveal className={align === "center" ? "mx-auto max-w-2xl text-center" : "max-w-2xl"}>
      <div className="text-[11px] font-bold uppercase tracking-[0.22em] text-primary">{eyebrow}</div>
      <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-foreground md:text-[2.6rem] md:leading-[1.08]">
        {title}
      </h2>
      {lede && <p className="mt-4 text-base leading-relaxed text-muted-foreground">{lede}</p>}
    </Reveal>
  );
}

function HowItWorks() {
  const steps = [
    {
      n: "01",
      title: "Verify once",
      body: "Create an account with your pilot invite, complete KYC, and confirm your phone. Identity is checked before any money moves.",
      icon: <FileCheck2 className="h-5 w-5" />,
    },
    {
      n: "02",
      title: "Fund in CAD",
      body: "Buy CCT by Interac e-Transfer at published rates. Every deposit is reconciled and confirmed by an operator before credit.",
      icon: <Coins className="h-5 w-5" />,
    },
    {
      n: "03",
      title: "Spend with merchants",
      body: "Pay approved Canadian merchants in CCT, or convert to CCPT and pay approved Cuban merchants — in app or by Solana Pay QR.",
      icon: <Globe2 className="h-5 w-5" />,
    },
  ];

  return (
    <section id="how-it-works" className="scroll-mt-20 bg-surface py-24">
      <div className="container mx-auto px-4">
        <SectionHead
          eyebrow="How it works"
          title="A closed-loop corridor, not an exchange."
          lede="Three deliberate steps. Each one has a compliance checkpoint built into it, so value only ever moves toward a real merchant."
        />
        <div className="mt-14 grid gap-6 md:grid-cols-3">
          {steps.map((s, i) => (
            <Reveal key={s.n} delay={i * 110}>
              <div className="group cc-hairline relative h-full overflow-hidden rounded-2xl border bg-card p-7 transition-shadow duration-300 hover:shadow-[var(--shadow-elegant)]">
                <div className="font-display text-5xl leading-none text-muted-foreground/25">{s.n}</div>
                <div className="mt-5 flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  {s.icon}
                </div>
                <h3 className="mt-4 text-xl font-bold text-foreground">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{s.body}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

function Marketplace() {
  return (
    <section className="py-24">
      <div className="container mx-auto px-4">
        <div className="grid gap-6 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
          <SectionHead
            eyebrow="Marketplace"
            title="Real merchants. Real goods."
            lede="Every listing belongs to a reviewed and approved business. Browse what pilot merchants are offering right now."
          />
          <Reveal delay={120}>
            <Link
              to="/marketplace" search={{ q: undefined }}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary underline-offset-4 hover:underline"
            >
              View all listings <ArrowUpRight className="h-4 w-4" />
            </Link>
          </Reveal>
        </div>
        <Reveal delay={80} className="mt-12">
          <MarketplacePreview />
        </Reveal>
      </div>
    </section>
  );
}

function TrustCenter() {
  const pillars = [
    {
      icon: <ShieldCheck className="h-5 w-5" />,
      title: "Compliance-first",
      body: "KYC on every buyer, FINTRAC-aligned recordkeeping, sanctions screening, and a full admin audit trail on privileged actions.",
    },
    {
      icon: <Lock className="h-5 w-5" />,
      title: "Closed-loop by design",
      body: "No Canadian cash-out. CCT spends only with approved merchants; CCPT redeems only through licensed Cuban channels.",
    },
    {
      icon: <BadgeCheck className="h-5 w-5" />,
      title: "Reviewed merchants",
      body: "Businesses are vetted, risk-rated, and can be limited or suspended. Customer funds always back real goods and services.",
    },
    {
      icon: <Building2 className="h-5 w-5" />,
      title: "Operator-controlled settlement",
      body: "Merchant payouts run through a reviewed settlement queue with holds, approvals, and reconciliation before anything is paid.",
    },
  ];

  return (
    <section className="bg-navy py-24 text-secondary-foreground">
      <div className="container mx-auto px-4">
        <Reveal className="max-w-2xl">
          <div className="text-[11px] font-bold uppercase tracking-[0.22em] text-primary">Trust center</div>
          <h2 className="mt-3 text-3xl font-extrabold tracking-tight md:text-[2.6rem] md:leading-[1.08]">
            Built for scrutiny before scale.
          </h2>
          <p className="mt-4 text-base leading-relaxed opacity-75">
            This is financial infrastructure between two jurisdictions. Every control exists so the corridor stays
            lawful, auditable and boring — in the best possible way.
          </p>
        </Reveal>

        <div className="mt-14 grid gap-px overflow-hidden rounded-2xl border border-white/10 bg-white/10 sm:grid-cols-2">
          {pillars.map((p, i) => (
            <Reveal key={p.title} delay={i * 90}>
              <div className="h-full bg-navy p-7">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 text-primary">
                  {p.icon}
                </div>
                <h3 className="mt-4 text-lg font-bold">{p.title}</h3>
                <p className="mt-2 text-sm leading-relaxed opacity-70">{p.body}</p>
              </div>
            </Reveal>
          ))}
        </div>

        <Reveal delay={120}>
          <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm">
            <Link to="/compliance" className="opacity-80 underline-offset-4 hover:underline">
              Compliance program
            </Link>
            <Link to="/risk-disclosure" className="opacity-80 underline-offset-4 hover:underline">
              Risk disclosure
            </Link>
            <Link to="/fees" className="opacity-80 underline-offset-4 hover:underline">
              Fees
            </Link>
            <Link to="/acceptable-use" className="opacity-80 underline-offset-4 hover:underline">
              Acceptable use
            </Link>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

function Rails() {
  return (
    <section className="bg-surface py-24">
      <div className="container mx-auto grid items-center gap-14 px-4 lg:grid-cols-2">
        <div className="min-w-0">
          <SectionHead
            eyebrow="Rails"
            title="Solana settlement, without the casino."
            lede="Tokens are issued on Solana for speed and traceability — but they are utility credits inside a closed loop, not tradable assets. The pilot runs on devnet only."
          />
          <Reveal delay={120}>
            <ul className="mt-8 space-y-4">
              {[
                ["Wallet-optional", "Connect Phantom to verify ownership, or use the platform wallet and connect later."],
                ["Solana Pay QR", "Merchants generate a payment request; confirmation is matched to an on-chain signature."],
                ["Traceable ledger", "Every credit, spend, conversion and refund is written to an auditable ledger."],
              ].map(([t, d]) => (
                <li key={t} className="flex min-w-0 gap-3">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                  <span className="min-w-0">
                    <span className="font-semibold text-foreground">{t}</span>
                    <span className="text-muted-foreground"> — {d}</span>
                  </span>
                </li>
              ))}
            </ul>
          </Reveal>
        </div>

        <Reveal delay={140} className="min-w-0">
          <div className="cc-hairline rounded-3xl border bg-card p-7 shadow-[var(--shadow-card)]">
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4">
              <div className="min-w-0">
                <div className="text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground">
                  Your wallet
                </div>
                <div className="mt-1 truncate text-lg font-bold text-foreground">CCT · CCPT balances</div>
              </div>
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Wallet className="h-5 w-5" />
              </span>
            </div>
            <div className="mt-6 space-y-3">
              {[
                ["CCT", "Spendable with Canadian merchants", "Canada"],
                ["CCPT", "Spendable with approved Cuban merchants", "Cuba"],
              ].map(([sym, note, region]) => (
                <div key={sym} className="cc-hairline grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-xl border bg-surface px-4 py-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-primary text-primary-foreground text-xs font-bold">
                    {sym === "CCT" ? "C" : "P"}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-bold text-foreground">{sym}</span>
                    <span className="block truncate text-xs text-muted-foreground">{note}</span>
                  </span>
                  <span className="shrink-0 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                    {region}
                  </span>
                </div>
              ))}
            </div>
            <p className="mt-6 text-xs leading-relaxed text-muted-foreground">
              Devnet only during the pilot. Tokens have no secondary market and cannot be cashed out in Canada.
            </p>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

function Pilot() {
  return (
    <section className="py-24">
      <div className="container mx-auto px-4">
        <SectionHead
          align="center"
          eyebrow="Pilot program"
          title="Access is invite-only."
          lede="We are onboarding a small, controlled group of customers and merchants so every flow can be observed end to end before wider release."
        />
        <div className="mx-auto mt-12 grid max-w-3xl gap-5 sm:grid-cols-2">
          <Reveal>
            <div className="cc-hairline h-full rounded-2xl border bg-card p-7">
              <h3 className="text-lg font-bold text-foreground">Customers</h3>
              <p className="mt-2 text-sm text-muted-foreground">
                Redeem an invite code, verify your identity, and start supporting merchants directly.
              </p>
              <Button className="mt-5 w-full" asChild>
                <Link to="/signup">Redeem invite</Link>
              </Button>
            </div>
          </Reveal>
          <Reveal delay={110}>
            <div className="cc-hairline h-full rounded-2xl border bg-card p-7">
              <h3 className="text-lg font-bold text-foreground">Merchants</h3>
              <p className="mt-2 text-sm text-muted-foreground">
                Apply for review, list goods and services, and settle through the operator-managed queue.
              </p>
              <Button variant="outline" className="mt-5 w-full" asChild>
                <Link to="/merchant/apply">Apply as merchant</Link>
              </Button>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

function FinalCta() {
  return (
    <section className="container mx-auto px-4 pb-24">
      <Reveal>
        <div
          className="cc-grain relative overflow-hidden rounded-3xl px-6 py-16 text-center text-secondary-foreground sm:px-12"
          style={{ background: "var(--gradient-hero)" }}
        >
          <div
            aria-hidden
            className="cc-drift pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full opacity-40 blur-3xl"
            style={{ background: "radial-gradient(circle, var(--maple), transparent 65%)" }}
          />
          <h2 className="relative text-3xl font-extrabold tracking-tight md:text-5xl">
            Send value the{" "}
            <span className="font-display font-normal italic text-primary">merchant-direct</span> way.
          </h2>
          <p className="relative mx-auto mt-4 max-w-xl text-base opacity-80">
            Join the pilot and help prove a compliant Canada–Cuba payment corridor.
          </p>
          <div className="relative mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Button size="lg" className="h-12 px-6 text-base" asChild>
              <Link to="/signup">Create account</Link>
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="h-12 border-white/25 bg-white/5 px-6 text-base text-secondary-foreground hover:bg-white/10"
              asChild
            >
              <Link to="/about">Learn more</Link>
            </Button>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
