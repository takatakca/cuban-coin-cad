import { useEffect, useState } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { Coins, Menu, UserRound, X } from "lucide-react";
import { cn } from "@/lib/utils";

const PUBLIC_LINKS = [
  { to: "/marketplace", label: "Marketplace" },
  { to: "/about", label: "About" },
  { to: "/compliance", label: "Compliance" },
] as const;

const USER_LINKS = [
  { to: "/dashboard", label: "Dashboard" },
  { to: "/orders", label: "Orders" },
  { to: "/kyc", label: "Verify" },
  { to: "/security", label: "Security" },
  { to: "/wallet", label: "Wallet" },
] as const;

export function Header() {
  const { user, signOut, hasRole } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const links = [
    ...PUBLIC_LINKS,
    ...(user ? USER_LINKS : []),
    ...(hasRole("merchant") ? ([{ to: "/merchant", label: "Merchant" }] as const) : []),
    ...(hasRole("admin") ? ([{ to: "/admin", label: "Admin" }] as const) : []),
  ];

  return (
    <header
      className={cn(
        "sticky top-0 z-50 w-full border-b border-secondary-foreground/10 bg-navy text-secondary-foreground transition-all duration-300",
        scrolled && "bg-navy/95 shadow-[var(--shadow-elegant)] backdrop-blur-xl",
      )}
    >
      <div className="container mx-auto grid min-h-20 grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-4 lg:grid-cols-[auto_minmax(0,1fr)_auto]">
        <Link
          to="/"
          className="flex min-w-0 items-center gap-3"
          aria-label="Canada Coin Token home"
        >
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-[10px] bg-primary text-primary-foreground shadow-sm">
            <Coins className="h-[18px] w-[18px]" />
          </span>
          <span className="min-w-0">
            <span className="block truncate font-display text-[19px] font-bold text-secondary-foreground">
              Canada Coin <span className="text-hero-accent">Token</span>
            </span>
            <span className="hidden text-[10px] font-semibold uppercase tracking-[0.18em] text-secondary-foreground/45 sm:block">
              Trusted commerce account
            </span>
          </span>
        </Link>

        <nav className="hidden items-center justify-center gap-1 lg:flex">
          {links.map((l) => (
            <Link
              key={l.to}
              to={l.to}
              className={cn(
                "border-b border-transparent px-3 py-2 text-sm font-medium text-secondary-foreground/65 transition-colors hover:border-secondary-foreground/70 hover:text-secondary-foreground",
                pathname === l.to && "border-primary text-secondary-foreground",
              )}
            >
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          {user ? (
            <Button
              variant="secondary"
              size="sm"
              className="hidden rounded-full bg-secondary-foreground px-4 text-navy hover:bg-secondary-foreground/90 sm:inline-flex"
              onClick={async () => {
                await signOut();
                navigate({ to: "/" });
              }}
            >
              Sign out
            </Button>
          ) : (
            <>
              <Button
                variant="ghost"
                size="sm"
                className="hidden text-secondary-foreground hover:bg-secondary-foreground/10 hover:text-secondary-foreground sm:inline-flex"
                asChild
              >
                <Link to="/login">Log in</Link>
              </Button>
              <Button
                size="sm"
                className="hidden rounded-full bg-secondary-foreground px-4 text-navy hover:bg-secondary-foreground/90 sm:inline-flex"
                asChild
              >
                <Link to="/signup">
                  <UserRound className="h-3.5 w-3.5" /> Create account
                </Link>
              </Button>
            </>
          )}
          <button
            type="button"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
            className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-secondary-foreground/20 text-secondary-foreground lg:hidden"
          >
            {open ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {open && (
        <div className="border-t border-secondary-foreground/10 bg-navy lg:hidden">
          <nav className="container mx-auto grid gap-1 px-4 py-4">
            {links.map((l) => (
              <Link
                key={l.to}
                to={l.to}
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-secondary-foreground hover:bg-secondary-foreground/10"
              >
                {l.label}
              </Link>
            ))}
            <div className="mt-3 grid gap-2">
              {user ? (
                <Button
                  variant="outline"
                  onClick={async () => {
                    await signOut();
                    navigate({ to: "/" });
                  }}
                >
                  Sign out
                </Button>
              ) : (
                <>
                  <Button variant="outline" asChild>
                    <Link to="/login">Log in</Link>
                  </Button>
                  <Button asChild>
                    <Link to="/signup">Request access</Link>
                  </Button>
                </>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
