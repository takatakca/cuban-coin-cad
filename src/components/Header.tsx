import { Link, useNavigate } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { Coins } from "lucide-react";

export function Header() {
  const { user, signOut, hasRole } = useAuth();
  const navigate = useNavigate();

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border bg-background/95 backdrop-blur">
      <div className="container mx-auto flex h-16 items-center justify-between px-4">
        <Link to="/" className="flex items-center gap-2 font-bold text-secondary">
          <span className="flex h-8 w-8 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <Coins className="h-5 w-5" />
          </span>
          <span>Canada Coin Token</span>
        </Link>
        <nav className="hidden items-center gap-6 md:flex">
          <Link to="/marketplace" className="text-sm font-medium text-foreground hover:text-primary">
            Marketplace
          </Link>
          <Link to="/about" className="text-sm font-medium text-foreground hover:text-primary">
            About
          </Link>
          {user && (
            <>
              <Link to="/dashboard" className="text-sm font-medium text-foreground hover:text-primary">Dashboard</Link>
              <Link to="/orders" className="text-sm font-medium text-foreground hover:text-primary">Orders</Link>
              <Link to="/kyc" className="text-sm font-medium text-foreground hover:text-primary">Verify</Link>
              <Link to="/security" className="text-sm font-medium text-foreground hover:text-primary">Security</Link>
              <Link to="/wallet" className="text-sm font-medium text-foreground hover:text-primary">Wallet</Link>
            </>
          )}
          {hasRole("merchant") && (
            <Link to="/merchant" className="text-sm font-medium text-foreground hover:text-primary">
              Merchant
            </Link>
          )}
          {hasRole("admin") && (
            <Link to="/admin" className="text-sm font-medium text-foreground hover:text-primary">
              Admin
            </Link>
          )}
        </nav>
        <div className="flex items-center gap-2">
          {user ? (
            <Button
              variant="outline"
              size="sm"
              onClick={async () => {
                await signOut();
                navigate({ to: "/" });
              }}
            >
              Sign out
            </Button>
          ) : (
            <>
              <Button variant="ghost" size="sm" asChild>
                <Link to="/login">Log in</Link>
              </Button>
              <Button size="sm" asChild>
                <Link to="/signup">Sign up</Link>
              </Button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
