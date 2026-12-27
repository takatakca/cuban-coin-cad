import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Bot, Send, ShieldCheck } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type Prepared =
  | { kind: "payment"; amount: number; token: string; merchant?: string }
  | { kind: "conversion"; amount: number }
  | { kind: "add_money"; amount?: number }
  | { kind: "support" };

interface Msg {
  id: string;
  role: "user" | "assistant";
  text: string;
  prepared?: Prepared;
}

const CONTEXTS: { match: RegExp; intro: string; suggestions: string[] }[] = [
  {
    match: /wallet/i,
    intro:
      "Your wallet holds CCT (funded in Canadian dollars) and CCPT (accepted by participating merchants). I can explain a balance, prepare a conversion, or help you link a wallet.",
    suggestions: [
      "Explain my balances",
      "Convert CCT to CCPT",
      "Add money",
      "Is linking a wallet required?",
    ],
  },
  {
    match: /marketplace|merchant|store/i,
    intro:
      "Looking for something specific? I can help you narrow the marketplace by category, city or price.",
    suggestions: [
      "Find a merchant",
      "Show food merchants",
      "What can I buy under 2,000 CCPT?",
      "How does checkout work?",
    ],
  },
  {
    match: /add money|buy|fund/i,
    intro:
      "I can walk you through funding your account and explain how long a transfer usually takes to appear.",
    suggestions: [
      "How do I add money?",
      "Why is my deposit pending?",
      "What are my limits?",
      "Explain the rate",
    ],
  },
  {
    match: /security|verification|kyc/i,
    intro:
      "I can explain your verification status, protections on your account and what each security setting does. I can never change them for you.",
    suggestions: [
      "What does verification unlock?",
      "Explain my sessions",
      "How is my money protected?",
    ],
  },
  {
    match: /activity|orders|receipt/i,
    intro: "I can help you find a receipt, explain a status, or point you to the right order.",
    suggestions: ["Find a receipt", "Explain a pending payment", "Where is my order?"],
  },
];

const DEFAULT_CONTEXT = {
  intro:
    "I can explain your balances, find merchants, look up orders and prepare a payment or conversion for you. You always confirm money movement yourself on the review screen.",
  suggestions: ["Add money", "Explain my balances", "Convert CCT to CCPT", "Find a merchant"],
};

function contextFor(context: string) {
  return CONTEXTS.find((c) => c.match.test(context)) ?? DEFAULT_CONTEXT;
}

/** Local, read-and-prepare only. The assistant never executes money movement. */
function respond(input: string): Msg {
  const text = input.toLowerCase();
  const amount = Number(text.match(/([\d][\d,.]*)/)?.[1]?.replace(/,/g, "") ?? 0);
  const id = crypto.randomUUID();

  if (/(pay|send)/.test(text)) {
    const merchant = input.match(/(?:pay|to)\s+([A-Z][\w' ]+?)(?:\s+\d|$)/)?.[1]?.trim();
    return {
      id,
      role: "assistant",
      text: "Payment prepared. Review the details and confirm it yourself.",
      prepared: {
        kind: "payment",
        amount: amount || 0,
        token: /cct\b/.test(text) ? "CCT" : "CCPT",
        merchant,
      },
    };
  }
  if (/convert/.test(text)) {
    return {
      id,
      role: "assistant",
      text: "Conversion prepared — CCT to CCPT at the configured platform rate.",
      prepared: { kind: "conversion", amount: amount || 0 },
    };
  }
  if (/(add money|deposit|fund|top up|interac)/.test(text)) {
    return {
      id,
      role: "assistant",
      text: "You can add money by Interac e-Transfer. I've opened the funding flow for you.",
      prepared: { kind: "add_money", amount: amount || undefined },
    };
  }
  if (/(balance|how much|purchasing)/.test(text)) {
    return {
      id,
      role: "assistant",
      text: "Your purchasing power is the total of your CCT and CCPT balances. CCT is funded in Canadian dollars; CCPT is what participating merchants in Cuba accept. Your live figures are on Overview and Wallet.",
    };
  }
  if (/(merchant|shop|buy|market|restaurant)/.test(text)) {
    return {
      id,
      role: "assistant",
      text: "You can browse participating merchants in the Marketplace, filtered by category, location and accepted token.",
      prepared: { kind: "support" },
    };
  }
  return {
    id,
    role: "assistant",
    text: "I can help with balances, activity, orders, verification status and finding merchants — and I can prepare a payment or conversion for you to review.",
  };
}

export function AssistantLauncher({ context }: { context: string }) {
  const ctx = contextFor(context);
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([
    { id: "intro", role: "assistant", text: ctx.intro },
  ]);
  const [input, setInput] = useState("");
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMessages((m) =>
      m.length === 1 ? [{ id: "intro", role: "assistant", text: ctx.intro }] : m,
    );
  }, [ctx.intro]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, open]);

  function send(value: string) {
    const v = value.trim();
    if (!v) return;
    setMessages((m) => [...m, { id: crypto.randomUUID(), role: "user", text: v }, respond(v)]);
    setInput("");
  }

  return (
    <>
      <Button
        variant="ghost"
        size="sm"
        onClick={() => setOpen(true)}
        className="gap-1.5 rounded-full bg-navy px-3 text-secondary-foreground hover:bg-navy/90 hover:text-secondary-foreground"
      >
        <Bot className="h-4 w-4" />
        <span className="hidden sm:inline">Ask Canada Coin</span>
      </Button>

      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="right" className="flex w-full flex-col gap-0 p-0 sm:max-w-[420px]">
          <SheetHeader className="cc-hairline border-b px-5 py-4">
            <SheetTitle className="flex items-center gap-2 text-[13px] font-bold uppercase tracking-[0.14em]">
              Canada Coin Assistant
              <span className="inline-flex items-center gap-1 text-[10px] font-semibold normal-case tracking-normal text-success">
                <span className="h-1.5 w-1.5 rounded-full bg-success" /> Online
              </span>
            </SheetTitle>
            <p className="text-xs text-muted-foreground">Account &amp; marketplace assistance</p>
            <p className="cc-label mt-1">Viewing · {context}</p>
          </SheetHeader>

          <div className="flex-1 space-y-4 overflow-y-auto px-5 py-5">
            {messages.map((m) => (
              <div
                key={m.id}
                className={cn("text-sm leading-relaxed", m.role === "user" && "flex justify-end")}
              >
                {m.role === "user" ? (
                  <span className="max-w-[85%] rounded-2xl bg-primary px-3.5 py-2 text-primary-foreground">
                    {m.text}
                  </span>
                ) : (
                  <div className="space-y-3 text-foreground">
                    <p>{m.text}</p>
                    {m.prepared && (
                      <PreparedCard prepared={m.prepared} onNavigate={() => setOpen(false)} />
                    )}
                  </div>
                )}
              </div>
            ))}
            <div ref={endRef} />
          </div>

          <div className="cc-hairline border-t px-5 py-4">
            <div className="flex flex-wrap gap-1.5 pb-3">
              {ctx.suggestions.map((s: string) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => send(s)}
                  className="cc-hairline rounded-full border px-2.5 py-1 text-xs text-muted-foreground transition-colors hover:bg-surface-2 hover:text-foreground"
                >
                  {s}
                </button>
              ))}
            </div>
            <form
              className="flex items-end gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                send(input);
              }}
            >
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about your account or the marketplace"
                aria-label="Message the assistant"
                className="cc-hairline h-10 min-w-0 flex-1 rounded-xl border bg-surface px-3 text-sm outline-none focus:border-ring"
              />
              <Button type="submit" size="icon" className="h-10 w-10 shrink-0" aria-label="Send">
                <Send className="h-4 w-4" />
              </Button>
            </form>
            <p className="mt-3 flex items-start gap-1.5 text-[11px] leading-snug text-muted-foreground">
              <ShieldCheck className="mt-px h-3.5 w-3.5 shrink-0" />
              Canada Coin support will never ask for your password, one-time code, private key or
              recovery phrase. The assistant cannot move money or change your security settings.
            </p>
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}

function PreparedCard({ prepared, onNavigate }: { prepared: Prepared; onNavigate: () => void }) {
  if (prepared.kind === "support") {
    return (
      <Button variant="outline" size="sm" asChild onClick={onNavigate}>
        <Link to="/marketplace" search={{ q: undefined }}>
          Browse marketplace
        </Link>
      </Button>
    );
  }

  const label =
    prepared.kind === "payment"
      ? "Payment prepared"
      : prepared.kind === "conversion"
        ? "Conversion prepared"
        : "Add money";
  const intent =
    prepared.kind === "payment" ? "pay" : prepared.kind === "conversion" ? "convert" : "add_money";

  return (
    <div className="cc-hairline rounded-2xl border bg-surface p-4">
      <div className="cc-label">{label}</div>
      {"amount" in prepared && !!prepared.amount && (
        <div className="cc-num mt-1 text-xl font-bold text-foreground">
          {prepared.amount.toLocaleString("en-CA")}{" "}
          {prepared.kind === "payment" ? prepared.token : "CCT"}
        </div>
      )}
      {prepared.kind === "payment" && prepared.merchant && (
        <div className="text-sm text-muted-foreground">{prepared.merchant}</div>
      )}
      <Button size="sm" className="mt-3 w-full" asChild onClick={onNavigate}>
        <Link to="/transfer" search={{ intent } as never}>
          Review {prepared.kind === "conversion" ? "conversion" : "payment"}
        </Link>
      </Button>
      <p className="mt-2 text-[11px] text-muted-foreground">
        You confirm this yourself. The assistant cannot submit it.
      </p>
    </div>
  );
}
