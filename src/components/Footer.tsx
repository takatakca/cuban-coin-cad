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
              <li>Marketplace</li>
              <li>Buy CCT</li>
              <li>Merchant program</li>
            </ul>
          </div>
          <div>
            <h4 className="font-semibold">Compliance</h4>
            <ul className="mt-2 space-y-1 text-sm opacity-80">
              <li>KYC required</li>
              <li>FINTRAC-aligned records</li>
              <li>Sanctions screening</li>
            </ul>
          </div>
          <div>
            <h4 className="font-semibold">Contact</h4>
            <ul className="mt-2 space-y-1 text-sm opacity-80">
              <li>canadatoken.ca</li>
            </ul>
          </div>
        </div>
        <p className="mt-8 border-t border-white/10 pt-4 text-xs opacity-60">
          © {new Date().getFullYear()} Canada Coin Token. CCT and CCPT are closed-loop merchant utility tokens, not investments.
        </p>
      </div>
    </footer>
  );
}
