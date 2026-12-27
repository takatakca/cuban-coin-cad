import { useEffect, type ReactNode } from "react";
import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  Activity as ActivityIcon,
  ArrowLeftRight,
  BadgeCheck,
  Bell,
  Coins,
  LayoutGrid,
  LifeBuoy,
  LogOut,
  Package,
  Search,
  ShieldCheck,
  Store,
  Wallet as WalletIcon,
} from "lucide-react";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";
import { BottomNav } from "@/components/nav/BottomNav";
import { AssistantLauncher } from "@/components/assistant/AssistantLauncher";
import { Button } from "@/components/ui/button";
import { CommandPalette, useCommandPalette } from "@/components/search/CommandPalette";

const PRIMARY = [
  { to: "/dashboard", label: "Overview", icon: LayoutGrid },
  { to: "/wallet", label: "Wallet", icon: WalletIcon },
  { to: "/transfer", label: "Transfer", icon: ArrowLeftRight },
  { to: "/marketplace", label: "Marketplace", icon: Store },
  { to: "/activity", label: "Activity", icon: ActivityIcon },
] as const;

const SECONDARY = [
  { to: "/orders", label: "Orders", icon: Package },
  { to: "/kyc", label: "Verification", icon: BadgeCheck },
  { to: "/security", label: "Security", icon: ShieldCheck },
  { to: "/feedback", label: "Support", icon: LifeBuoy },
] as const;

export function AppShell({
  title,
  children,
  rail,
}: {
  title: string;
  children: ReactNode;
  rail?: ReactNode;
}) {
  const { user, signOut, hasRole } = useAuth();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { open: paletteOpen, setOpen: setPaletteOpen } = useCommandPalette();

  useEffect(() => setPaletteOpen(false), [pathname, setPaletteOpen]);

  const initials = (user?.email ?? "?").slice(0, 2).toUpperCase();

  return (
    <div className="min-h-screen bg-stone">
      <aside className="cc-hairline fixed inset-y-0 left-0 z-40 hidden w-[240px] flex-col border-r bg-background lg:flex">
        <Link to="/" className="flex items-center gap-2.5 px-5 py-5">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-navy text-secondary-foreground">
            <Coins className="h-[18px] w-[18px]" />
          </span>
          <span className="min-w-0">
            <span className="block truncate text-[13.5px] font-bold leading-tight tracking-tight text-foreground">
              Canada Coin Token
            </span>
            <span className="cc-label block">Money network</span>
          </span>
        </Link>

        <nav className="flex-1 overflow-y-auto px-3 pb-4">
          <NavGroup items={PRIMARY} pathname={pathname} />
          <div className="my-4 h-px bg-hairline" />
          <NavGroup items={SECONDARY} pathname={pathname} />
          {(hasRole("merchant") || hasRole("admin")) && (
            <>
              <div className="my-4 h-px bg-hairline" />
              <NavGroup
                items={[
                  ...(hasRole("merchant")
                    ? [{ to: "/merchant", label: "Merchant", icon: Store } as const]
                    : []),
                  ...(hasRole("admin")
                    ? [{ to: "/admin", label: "Operations", icon: ShieldCheck } as const]
                    : []),
                ]}
                pathname={pathname}
              />
            </>
          )}
        </nav>

        <div className="cc-hairline border-t px-3 py-3">
          <div className="flex items-center gap-2 rounded-xl px-2 py-2">
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-surface-2 text-[11px] font-bold text-foreground">
              {initials}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-xs font-semibold text-foreground">
                {user?.email ?? "Guest"}
              </span>
              <span className="flex items-center gap-1.5">
                <EnvChip>Pilot</EnvChip>
                <EnvChip>Devnet</EnvChip>
              </span>
            </span>
            <button
              type="button"
              aria-label="Sign out"
              onClick={async () => {
                await signOut();
                navigate({ to: "/" });
              }}
              className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      <div className="lg:pl-[240px]">
        <header className="cc-hairline sticky top-0 z-30 border-b bg-background/85 backdrop-blur-xl">
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 sm:px-6">
            <div className="flex min-w-0 items-center gap-4">
              <Link
                to="/"
                className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-navy text-secondary-foreground lg:hidden"
              >
                <Coins className="h-4 w-4" />
              </Link>
              <h1 className="truncate text-base font-semibold tracking-tight text-foreground sm:text-lg">
                {title}
              </h1>
              <button
                type="button"
                onClick={() => setPaletteOpen(true)}
                className="cc-hairline hidden h-9 min-w-0 max-w-md flex-1 items-center gap-2 rounded-full border bg-surface px-3 text-left text-sm text-muted-foreground transition-colors hover:border-ring xl:flex"
                aria-label="Search merchants, transactions, orders and help"
              >
                <Search className="h-4 w-4 shrink-0" />
                <span className="min-w-0 flex-1 truncate">Search merchants, pages and actions</span>
                <kbd className="shrink-0 rounded border border-hairline px-1.5 py-0.5 text-[10px]">
                  ⌘K
                </kbd>
              </button>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <Button
                variant="ghost"
                size="icon"
                className="xl:hidden"
                aria-label="Search"
                onClick={() => setPaletteOpen(true)}
              >
                <Search className="h-4 w-4" />
              </Button>
              <AssistantLauncher context={title} />
              <Button variant="ghost" size="icon" asChild aria-label="Notifications">
                <Link to="/dashboard">
                  <Bell className="h-4 w-4" />
                </Link>
              </Button>

              <Link
                to="/security"
                aria-label="Account"
                className="grid h-8 w-8 place-items-center rounded-full bg-surface-2 text-[11px] font-bold text-foreground"
              >
                {initials}
              </Link>
            </div>
          </div>
        </header>

        <main key={pathname} className="cc-rise px-4 pb-24 pt-6 sm:px-6 lg:pb-12">
          {rail ? (
            <div className="mx-auto grid max-w-6xl gap-6 lg:grid-cols-[minmax(0,65fr)_minmax(0,35fr)]">
              <div className="min-w-0 space-y-6">{children}</div>
              <div className="min-w-0 space-y-4">{rail}</div>
            </div>
          ) : (
            <div className="mx-auto max-w-6xl">{children}</div>
          )}
        </main>
      </div>

      <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} />
      <BottomNav />
    </div>
  );
}

function EnvChip({ children }: { children: ReactNode }) {
  return (
    <span className="rounded-full bg-surface-2 px-1.5 py-px text-[9px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
      {children}
    </span>
  );
}

function NavGroup({
  items,
  pathname,
}: {
  items: readonly { to: string; label: string; icon: typeof LayoutGrid }[];
  pathname: string;
}) {
  return (
    <ul className="space-y-0.5">
      {items.map(({ to, label, icon: Icon }) => {
        const active = pathname === to || (to !== "/" && pathname.startsWith(to));
        return (
          <li key={to}>
            <Link
              to={to}
              className={cn(
                "flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13.5px] font-medium transition-colors",
                active
                  ? "bg-surface-2 text-foreground"
                  : "text-muted-foreground hover:bg-surface-2/70 hover:text-foreground",
              )}
            >
              <Icon className={cn("h-[17px] w-[17px] shrink-0", active && "text-primary")} />
              <span className="truncate">{label}</span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
