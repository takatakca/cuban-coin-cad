import { createFileRoute, Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { SiteLayout } from "@/components/SiteLayout";
import { LegalDisclaimer } from "@/components/LegalDisclaimer";
import { Button } from "@/components/ui/button";
import { Reveal } from "@/components/home/Reveal";
import { RateStrip } from "@/components/home/RateStrip";
import { MarketplacePreview } from "@/components/home/MarketplacePreview";
import { ProductComposite } from "@/components/home/ProductComposite";
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Bot,
  Check,
  FileClock,
  Fingerprint,
  MonitorSmartphone,
  Receipt,
  Repeat,
  ShieldCheck,
  Store,
} from "lucide-react";

const OG_IMAGE =
  "https://pub-bb2e103a32db4e198524a2e9ed8f35b4.r2.dev/b7965b6b-0a9f-4735-8e1a-35c16a42187b/id-preview-c7182deb--aebfefee-9b70-4605-b3c4-563ffbcf6d36.lovable.app-1780291994947.png";

const TITLE = "Canada Coin Token — money built for real commerce";
const DESCRIPTION =
  "A modern account, wallet and merchant marketplace connecting customers in Canada with participating businesses through CCT and CCPT.";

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
      <OperationalRail />
      <RateStrip />
      <MoneyOrganized />
      <ConvertSection />
      <ShopMerchants />
      <AccountProtection />
      <AssistantSection />
      <ForMerchants />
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
      <div className="container relative mx-auto px-4 py-12 md:py-20 lg:py-24">
        <div className="grid gap-12 border-l border-secondary-foreground/15 pl-5 md:pl-10 lg:grid-cols-12 lg:items-end lg:gap-14">
        <div className="min-w-0 lg:col-span-7">
          <Reveal>
            <div className="flex items-center gap-4">
              <span className="grid h-10 w-10 place-items-center bg-primary text-xs font-bold text-primary-foreground">CCT</span>
              <span className="cc-label text-secondary-foreground/55">The Canada–Cuba commerce account</span>
            </div>
          </Reveal>
          <Reveal delay={80}>
            <h1 className="mt-10 font-display text-[clamp(3.25rem,7vw,6.75rem)] font-normal leading-[0.92]">
              Canada Coin
              <br />
              <span className="italic text-primary">Token.</span>
            </h1>
          </Reveal>
          <Reveal delay={150}>
            <p className="mt-8 max-w-xl text-base leading-relaxed text-secondary-foreground/65 md:text-xl">
              A verified money account for adding funds, converting credits, and paying participating merchants across the Canada–Cuba corridor.
            </p>
          </Reveal>
          <Reveal delay={220}>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
               <Button size="lg" className="h-12 px-7 text-base" asChild>
                <Link to="/signup">
                  Open your account <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
              <Button
                size="lg"
                variant="outline"
                 className="h-12 border-secondary-foreground/25 bg-transparent px-7 text-base text-secondary-foreground hover:bg-secondary-foreground/10"
                asChild
              >
                <Link to="/marketplace" search={{ q: undefined }}>
                  Explore marketplace
                </Link>
              </Button>
            </div>
          </Reveal>
          <Reveal delay={290}>
            <ul className="mt-12 grid gap-3 border-t border-secondary-foreground/10 pt-6 text-sm text-secondary-foreground/65 sm:grid-cols-3">
              {["Identity verified accounts", "Reviewed merchants only", "Every payment gets a receipt"].map((t) => (
                <li key={t} className="flex items-center gap-2">
                  <Check className="h-4 w-4 shrink-0 text-primary" />
                  {t}
                </li>
              ))}
            </ul>
          </Reveal>
        </div>

        <Reveal delay={180} className="min-w-0 lg:col-span-5">
          <div className="relative border border-secondary-foreground/10 p-3 text-foreground sm:p-4">
            <div className="absolute -left-3 -top-3 h-8 w-8 border-l border-t border-primary" aria-hidden />
            <div className="absolute -bottom-3 -right-3 h-8 w-8 border-b border-r border-primary" aria-hidden />
            <div>
              <ProductComposite />
            </div>
          </div>
        </Reveal>
        </div>
        <div className="mt-16 grid gap-6 border-t border-secondary-foreground/10 pt-6 text-xs text-secondary-foreground/55 sm:grid-cols-3">
          <p><span className="mb-1 block font-semibold text-secondary-foreground">Account-led</span>Balances, activity, and receipts stay in one place.</p>
          <p><span className="mb-1 block font-semibold text-secondary-foreground">Merchant-ready</span>Spend only with reviewed participating businesses.</p>
          <p><span className="mb-1 block font-semibold text-secondary-foreground">Customer-controlled</span>You review every movement before confirming.</p>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */

const RAIL = ["Add CAD", "CCT", "Convert", "CCPT", "Merchant", "Purchase"];

function OperationalRail() {
  return (
    <section className="cc-hairline border-b bg-background">
      <div className="container mx-auto px-4 py-5">
        <ol className="flex flex-wrap items-center justify-center gap-x-3 gap-y-2">
          {RAIL.map((label, i) => (
            <li key={label} className="flex items-center gap-3">
              <span className="cc-label text-foreground">{label}</span>
              {i < RAIL.length - 1 && <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" aria-hidden />}
            </li>
          ))}
        </ol>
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
      <div className="cc-label text-primary">{eyebrow}</div>
      <h2 className="mt-3 font-display text-3xl font-bold text-foreground md:text-[2.5rem] md:leading-[1.12]">
        {title}
      </h2>
      {lede && <p className="mt-4 text-base leading-relaxed text-muted-foreground">{lede}</p>}
    </Reveal>
  );
}

function Panel({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`cc-hairline border bg-card p-5 shadow-[var(--shadow-card)] sm:p-6 ${className}`}>
      {children}
    </div>
  );
}

function Row({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="cc-hairline grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border bg-surface px-4 py-3">
      <span className="min-w-0">
        <span className="block truncate text-sm font-semibold text-foreground">{label}</span>
        {sub && <span className="block truncate text-[11px] text-muted-foreground">{sub}</span>}
      </span>
      <span className="cc-num shrink-0 text-sm font-bold text-foreground">{value}</span>
    </div>
  );
}

/* ------------------------------------------------------------------ */

function MoneyOrganized() {
  return (
    <section className="bg-surface py-20 md:py-24">
      <div className="container mx-auto grid items-center gap-12 px-4 lg:grid-cols-2">
        <div className="min-w-0">
          <SectionHead
            eyebrow="Your money, clearly organized"
            title="One account. Every balance in plain view."
            lede="Purchasing power, balances by token, recent payments and what needs your attention — the moment you sign in, without hunting through menus."
          />
          <Reveal delay={110}>
            <ul className="mt-8 space-y-4">
              {[
                ["Purchasing power first", "The number that matters is the largest thing on the screen."],
                ["Activity you can read", "Deposits, conversions, purchases and refunds in one timeline."],
                ["Receipts on everything", "Each transaction opens a full receipt you can save or dispute."],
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
          <Panel>
            <span className="cc-label">Available purchasing power</span>
            <div className="cc-num mt-1 text-4xl font-extrabold text-foreground">33,840</div>
            <div className="mt-4 space-y-2">
              <Row label="CCT" sub="Spendable with Canadian merchants" value="28,000.00" />
              <Row label="CCPT" sub="Spendable with participating Cuban merchants" value="5,840.00" />
            </div>
            <div className="mt-4 space-y-2">
              <Row label="Havana Market" sub="Payment · Completed" value="−500 CCPT" />
              <Row label="Interac e-Transfer" sub="Money added" value="+28,000 CCT" />
            </div>
          </Panel>
        </Reveal>
      </div>
    </section>
  );
}

function ConvertSection() {
  return (
    <section className="py-20 md:py-24">
      <div className="container mx-auto grid items-center gap-12 px-4 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)]">
        <Reveal className="order-2 min-w-0 lg:order-1">
          <Panel>
            <div className="flex items-center gap-2">
              <Repeat className="h-4 w-4 text-primary" />
              <span className="cc-label">Convert</span>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] sm:items-center">
              <div className="cc-hairline min-w-0 rounded-2xl border bg-surface p-4">
                <div className="cc-label">You convert</div>
                <div className="cc-num mt-1 truncate text-2xl font-bold text-foreground">2,000.00</div>
                <div className="text-xs text-muted-foreground">CCT · Available 28,000.00</div>
              </div>
              <ArrowRight className="mx-auto h-4 w-4 shrink-0 rotate-90 text-muted-foreground sm:rotate-0" />
              <div className="cc-hairline min-w-0 rounded-2xl border bg-surface p-4">
                <div className="cc-label">You receive</div>
                <div className="cc-num mt-1 truncate text-2xl font-bold text-foreground">2,000.00</div>
                <div className="text-xs text-muted-foreground">CCPT</div>
              </div>
            </div>
            <div className="mt-4 space-y-2">
              <Row label="Rate" value="1 CCT = 1 CCPT" />
              <Row label="Fee" value="$0" />
            </div>
          </Panel>
        </Reveal>
        <div className="order-1 min-w-0 lg:order-2">
          <SectionHead
            eyebrow="Convert without the noise"
            title="Two balances. One clear exchange."
            lede="Move CCT into CCPT when you're ready to shop with participating merchants. You always see the rate, the fee and the result before anything happens."
          />
          <Reveal delay={110}>
            <Button className="mt-8" asChild>
              <Link to="/signup">Open your account</Link>
            </Button>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

function ShopMerchants() {
  return (
    <section className="bg-surface py-20 md:py-24">
      <div className="container mx-auto px-4">
        <div className="grid gap-6 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
          <SectionHead
            eyebrow="Shop verified merchants"
            title="Real businesses. Real goods."
            lede="Every listing belongs to a reviewed and approved business. This is what participating merchants are offering right now."
          />
          <Reveal delay={110}>
            <Link
              to="/marketplace"
              search={{ q: undefined }}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary underline-offset-4 hover:underline"
            >
              View all listings <ArrowUpRight className="h-4 w-4" />
            </Link>
          </Reveal>
        </div>
        <Reveal delay={80} className="mt-10">
          <MarketplacePreview />
        </Reveal>
      </div>
    </section>
  );
}

function AccountProtection() {
  const items = [
    { icon: <Fingerprint className="h-5 w-5" />, title: "Identity verification", body: "Accounts are verified before larger amounts move. Email and phone confirmation are built in." },
    { icon: <MonitorSmartphone className="h-5 w-5" />, title: "Session visibility", body: "See where your account is signed in and sign out any device you don't recognise." },
    { icon: <ShieldCheck className="h-5 w-5" />, title: "Transaction review", body: "Every payment is reviewed and shown to you in full before you confirm it." },
    { icon: <Receipt className="h-5 w-5" />, title: "Refunds and disputes", body: "Report a problem straight from a receipt and track the outcome in your account." },
  ];
  return (
    <section className="bg-navy py-20 text-secondary-foreground md:py-24">
      <div className="container mx-auto px-4">
        <Reveal className="max-w-2xl">
          <div className="cc-label text-primary">Built around account protection</div>
          <h2 className="mt-3 text-3xl font-extrabold tracking-tight md:text-[2.5rem] md:leading-[1.08]">
            Protection you can actually see.
          </h2>
          <p className="mt-4 text-base leading-relaxed opacity-75">
            Controls are part of the product, not buried in a policy page. You can check them yourself at any time.
          </p>
        </Reveal>
        <div className="mt-12 grid gap-px overflow-hidden border border-secondary-foreground/10 bg-secondary-foreground/10 sm:grid-cols-2">
          {items.map((p, i) => (
            <Reveal key={p.title} delay={i * 80}>
              <div className="h-full bg-navy p-6 sm:p-7">
                <div className="flex h-11 w-11 items-center justify-center border border-secondary-foreground/10 bg-secondary-foreground/5 text-primary">{p.icon}</div>
                <h3 className="mt-4 font-display text-lg font-bold">{p.title}</h3>
                <p className="mt-2 text-sm leading-relaxed opacity-70">{p.body}</p>
              </div>
            </Reveal>
          ))}
        </div>
        <Reveal delay={120}>
          <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm">
            <Link to="/compliance" className="opacity-80 underline-offset-4 hover:underline">Compliance program</Link>
            <Link to="/risk-disclosure" className="opacity-80 underline-offset-4 hover:underline">Risk disclosure</Link>
            <Link to="/fees" className="opacity-80 underline-offset-4 hover:underline">Fees</Link>
            <Link to="/security" className="opacity-80 underline-offset-4 hover:underline">Account security</Link>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

function AssistantSection() {
  return (
    <section className="py-20 md:py-24">
      <div className="container mx-auto grid items-center gap-12 px-4 lg:grid-cols-2">
        <div className="min-w-0">
          <SectionHead
            eyebrow="Canada Coin Assistant"
            title="Help that prepares, never decides."
            lede="Ask where a deposit is, what a status means, or to find a merchant. The assistant can prepare a payment or conversion — but you always confirm it yourself on the normal review screen."
          />
          <Reveal delay={110}>
            <p className="mt-6 flex items-start gap-2 text-sm text-muted-foreground">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              Canada Coin will never ask for your password, one-time code, recovery phrase or private key.
            </p>
          </Reveal>
        </div>
        <Reveal delay={140} className="min-w-0">
          <Panel>
            <div className="flex items-center gap-2">
              <Bot className="h-4 w-4 text-primary" />
              <span className="cc-label">Canada Coin Assistant</span>
            </div>
            <div className="mt-4 space-y-3 text-sm">
              <div className="flex justify-end">
                <span className="max-w-[85%] rounded-2xl bg-primary px-3.5 py-2 text-primary-foreground">
                  Pay Havana Market 500
                </span>
              </div>
              <p className="text-foreground">Payment prepared. Review the details and confirm it yourself.</p>
              <div className="cc-hairline rounded-2xl border bg-surface p-4">
                <div className="cc-label">Payment prepared</div>
                <div className="cc-num mt-1 text-xl font-bold text-foreground">500 CCPT</div>
                <div className="text-sm text-muted-foreground">Havana Market</div>
                <div className="mt-3 rounded-lg bg-card px-3 py-2 text-[11px] text-muted-foreground">
                  You confirm this yourself. The assistant cannot submit it.
                </div>
              </div>
            </div>
          </Panel>
        </Reveal>
      </div>
    </section>
  );
}

function ForMerchants() {
  return (
    <section className="bg-surface py-20 md:py-24">
      <div className="container mx-auto grid items-center gap-12 px-4 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
        <Reveal className="min-w-0">
          <Panel>
            <div className="flex items-center gap-2">
              <Store className="h-4 w-4 text-primary" />
              <span className="cc-label">Merchant home</span>
            </div>
            <div className="mt-4 grid gap-2 sm:grid-cols-3">
              {[
                ["Available", "4,120.00"],
                ["Pending", "860.00"],
                ["Held", "0.00"],
              ].map(([k, v]) => (
                <div key={k} className="cc-hairline rounded-2xl border bg-surface p-4">
                  <div className="cc-label">{k}</div>
                  <div className="cc-num mt-1 text-lg font-bold text-foreground">{v}</div>
                </div>
              ))}
            </div>
            <div className="mt-4 space-y-2">
              <Row label="Orders needing action" sub="2 awaiting fulfilment" value="2" />
              <Row label="Settlement" sub="Requested · Under review" value="1,200.00" />
            </div>
          </Panel>
        </Reveal>
        <div className="min-w-0">
          <SectionHead
            eyebrow="For merchants"
            title="A storefront and a balance sheet."
            lede="List your goods, accept payment in the tokens your customers hold, and request settlement from one screen. Reviews and approvals are handled by our operations team, not by you."
          />
          <Reveal delay={110}>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button asChild>
                <Link to="/merchant/apply">Apply as a merchant</Link>
              </Button>
              <Button variant="outline" asChild>
                <Link to="/merchant-agreement">Merchant agreement</Link>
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
    <section className="container mx-auto px-4 py-20">
      <Reveal>
        <div className="cc-grain relative overflow-hidden bg-navy px-6 py-14 text-center text-secondary-foreground sm:px-12">
          <div className="relative mx-auto flex max-w-md items-center justify-center gap-2 text-xs opacity-75">
            <BadgeCheck className="h-4 w-4 text-primary" />
            Reviewed merchants · Verified accounts
          </div>
          <h2 className="relative mt-4 font-display text-3xl font-bold md:text-[2.75rem]">
            Money built for <span className="font-display font-normal italic text-primary">real commerce.</span>
          </h2>
          <div className="relative mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Button size="lg" className="h-12 px-6 text-base" asChild>
              <Link to="/signup">Open your account</Link>
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="h-12 border-white/25 bg-white/5 px-6 text-base text-secondary-foreground hover:bg-white/10"
              asChild
            >
              <Link to="/marketplace" search={{ q: undefined }}>
                Explore marketplace
              </Link>
            </Button>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
