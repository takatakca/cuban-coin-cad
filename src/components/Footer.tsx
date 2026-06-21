import { Link } from "@tanstack/react-router";

export function Footer() {
  return (
    <footer className="border-t border-border bg-secondary text-secondary-foreground">
      <div className="container mx-auto px-4 py-10">
        <div className="grid gap-8 md:grid-cols-4">
          <div>
            <h3 className="font-bold">Canada Coin Token</h3>
            <p className="mt-2 text-sm opacity-80">
              A Canada–Cuba merchant payment bridge built on closed-loop utility tokens.
            </p>
          </div>
          <div>
            <h4 className="font-semibold">Product</h4>
            <ul className="mt-2 space-y-1 text-sm opacity-80">
              <li><Link to="/marketplace" className="hover:underline">Marketplace</Link></li>
              <li><Link to="/buy" className="hover:underline">Buy CCT</Link></li>
              <li><Link to="/merchant/apply" className="hover:underline">Merchant program</Link></li>
              <li><Link to="/fees" className="hover:underline">Fees</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="font-semibold">Legal</h4>
            <ul className="mt-2 space-y-1 text-sm opacity-80">
              <li><Link to="/terms" className="hover:underline">Terms of Service</Link></li>
              <li><Link to="/privacy" className="hover:underline">Privacy Policy</Link></li>
              <li><Link to="/risk-disclosure" className="hover:underline">Risk Disclosure</Link></li>
              <li><Link to="/acceptable-use" className="hover:underline">Acceptable Use</Link></li>
              <li><Link to="/merchant-agreement" className="hover:underline">Merchant Agreement</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="font-semibold">Compliance</h4>
            <ul className="mt-2 space-y-1 text-sm opacity-80">
              <li><Link to="/compliance" className="hover:underline">Compliance program</Link></li>
              <li>KYC required</li>
              <li>FINTRAC-aligned records</li>
              <li>Sanctions screening</li>
              <li><Link to="/feedback" className="hover:underline">Pilot feedback</Link></li>
            </ul>
          </div>
        </div>
        <p className="mt-8 border-t border-white/10 pt-4 text-xs opacity-60">
          © {new Date().getFullYear()} Canada Coin Token. CCT and CCPT are closed-loop merchant utility credits — not investments, securities, or guaranteed-value instruments. No Canada cash-out. Solana features operate on devnet only.
        </p>
      </div>
    </footer>
  );
}
