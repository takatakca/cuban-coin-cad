import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import {
  Activity as ActivityIcon,
  ArrowDownToLine,
  ArrowLeftRight,
  BadgeCheck,
  LayoutGrid,
  LifeBuoy,
  Package,
  Search,
  ShieldCheck,
  Store,
  Wallet as WalletIcon,
} from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";

type Nav = { to: string; label: string; hint: string; icon: typeof LayoutGrid };

const DESTINATIONS: Nav[] = [
  { to: "/dashboard", label: "Overview", hint: "Balances and next steps", icon: LayoutGrid },
  { to: "/buy", label: "Add money", hint: "Fund your account", icon: ArrowDownToLine },
  { to: "/transfer", label: "Move money", hint: "Convert or pay", icon: ArrowLeftRight },
  { to: "/wallet", label: "Wallet", hint: "Tokens and linked wallet", icon: WalletIcon },
  { to: "/marketplace", label: "Marketplace", hint: "Participating merchants", icon: Store },
  { to: "/activity", label: "Activity", hint: "Receipts and history", icon: ActivityIcon },
  { to: "/orders", label: "Orders", hint: "Purchases and status", icon: Package },
  { to: "/kyc", label: "Verification", hint: "Identity checks", icon: BadgeCheck },
  { to: "/security", label: "Security", hint: "Sessions and protections", icon: ShieldCheck },
  { to: "/feedback", label: "Support", hint: "Get help", icon: LifeBuoy },
];

interface MerchantHit {
  id: string;
  business_name: string;
  city: string | null;
  country: string | null;
}

export function useCommandPalette() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  return { open, setOpen };
}

export function CommandPalette({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) {
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const [merchants, setMerchants] = useState<MerchantHit[]>([]);

  useEffect(() => {
    if (!open) setQ("");
  }, [open]);

  useEffect(() => {
    const term = q.trim();
    if (!open || term.length < 2) {
      setMerchants([]);
      return;
    }
    let cancelled = false;
    const t = setTimeout(async () => {
      const { data } = await supabase
        .from("merchants")
        .select("id, business_name, city, country")
        .eq("status", "approved")
        .ilike("business_name", `%${term}%`)
        .limit(5);
      if (!cancelled) setMerchants((data as MerchantHit[]) ?? []);
    }, 200);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [q, open]);

  const destinations = useMemo(() => {
    const term = q.trim().toLowerCase();
    if (!term) return DESTINATIONS.slice(0, 6);
    return DESTINATIONS.filter((d) => (d.label + " " + d.hint).toLowerCase().includes(term)).slice(
      0,
      6,
    );
  }, [q]);

  function go(fn: () => void) {
    onOpenChange(false);
    fn();
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="gap-0 overflow-hidden p-0 sm:max-w-[560px]">
        <DialogTitle className="sr-only">Search Canada Coin Token</DialogTitle>
        <div className="cc-hairline flex items-center gap-2.5 border-b px-4">
          <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
          <input
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search merchants, pages and actions"
            aria-label="Search"
            className="h-12 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          />
          <kbd className="hidden shrink-0 rounded border border-hairline px-1.5 py-0.5 text-[10px] text-muted-foreground sm:block">
            ESC
          </kbd>
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-2">
          {merchants.length > 0 && (
            <Group label="Merchants">
              {merchants.map((m) => (
                <Row
                  key={m.id}
                  icon={Store}
                  label={m.business_name}
                  hint={[
                    m.city,
                    m.country === "CU" ? "Cuba" : m.country === "CA" ? "Canada" : m.country,
                  ]
                    .filter(Boolean)
                    .join(", ")}
                  onSelect={() =>
                    go(() => navigate({ to: "/m/$merchantId", params: { merchantId: m.id } }))
                  }
                />
              ))}
            </Group>
          )}

          <Group label="Go to">
            {destinations.map((d) => (
              <Row
                key={d.to}
                icon={d.icon}
                label={d.label}
                hint={d.hint}
                onSelect={() => go(() => navigate({ to: d.to }))}
              />
            ))}
          </Group>

          {q.trim().length >= 2 && (
            <Group label="Search">
              <Row
                icon={Search}
                label={`Search the marketplace for “${q.trim()}”`}
                hint="Products and merchants"
                onSelect={() => go(() => navigate({ to: "/marketplace", search: { q: q.trim() } }))}
              />
            </Group>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function Group({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="py-1">
      <div className="cc-label px-3 py-1.5">{label}</div>
      <div className="space-y-0.5">{children}</div>
    </div>
  );
}

function Row({
  icon: Icon,
  label,
  hint,
  onSelect,
}: {
  icon: typeof LayoutGrid;
  label: string;
  hint?: string;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={cn(
        "flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left transition-colors",
        "hover:bg-surface-2 focus:bg-surface-2 focus:outline-none",
      )}
    >
      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-surface text-muted-foreground">
        <Icon className="h-4 w-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium text-foreground">{label}</span>
        {hint && <span className="block truncate text-xs text-muted-foreground">{hint}</span>}
      </span>
    </button>
  );
}
