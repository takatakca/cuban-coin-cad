import { Link, useRouterState } from "@tanstack/react-router";
import { Home, Store, QrCode, Wallet, User } from "lucide-react";
import { cn } from "@/lib/utils";

const ITEMS = [
  { to: "/", label: "Home", icon: Home, exact: true },
  { to: "/marketplace", label: "Marketplace", icon: Store },
  { to: "/transfer", label: "Pay", icon: QrCode, primary: true },
  { to: "/wallet", label: "Wallet", icon: Wallet },
  { to: "/dashboard", label: "Account", icon: User },
] as const;

export function BottomNav() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  return (
    <nav
      aria-label="Primary"
      className="cc-hairline fixed inset-x-0 bottom-0 z-40 border-t bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden"
    >
      <ul className="grid grid-cols-5">
        {ITEMS.map(({ to, label, icon: Icon, ...rest }) => {
          const active = "exact" in rest && rest.exact ? pathname === to : pathname.startsWith(to);
          const primary = "primary" in rest && rest.primary;
          return (
            <li key={to}>
              <Link
                to={to}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-h-14 flex-col items-center justify-center gap-1 px-1 py-2 text-[10px] font-semibold transition-colors",
                  active ? "text-foreground" : "text-muted-foreground",
                )}
              >
                <span
                  className={cn(
                    "grid h-8 w-8 place-items-center rounded-xl transition-colors",
                    primary
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : active
                        ? "bg-surface-2"
                        : "bg-transparent",
                  )}
                >
                  <Icon className="h-[18px] w-[18px]" />
                </span>
                <span className="truncate">{label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
