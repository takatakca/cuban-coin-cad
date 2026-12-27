import { createFileRoute, Link, useNavigate, useSearch } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { SiteLayout } from "@/components/SiteLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { loadPilotSettings, validateInviteCode, acceptInvite } from "@/lib/pilot";
import { CheckCircle2, Loader2, ShieldCheck, Smartphone, Wallet } from "lucide-react";

export const Route = createFileRoute("/signup")({
  head: () => ({
    meta: [
      { title: "Create your account — Canada Coin Token" },
      {
        name: "description",
        content:
          "Guided onboarding for the Canada Coin Token pilot: redeem your invite, create your account, verify your phone, and optionally connect a Phantom wallet.",
      },
      { property: "og:title", content: "Create your account — Canada Coin Token" },
      {
        property: "og:description",
        content: "Join the Canada–Cuba merchant payment pilot in a few guided steps.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  validateSearch: (s: Record<string, unknown>): { invite?: string } =>
    typeof s.invite === "string" ? { invite: s.invite } : {},
  component: Signup,
});

type StepKey = "invite" | "account" | "secure";

function Stepper({
  steps,
  current,
}: {
  steps: { key: StepKey; label: string }[];
  current: StepKey;
}) {
  const idx = steps.findIndex((s) => s.key === current);
  return (
    <div className="mt-6">
      <div className="flex items-center gap-2">
        {steps.map((s, i) => (
          <div key={s.key} className="flex flex-1 items-center gap-2">
            <div
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-xs font-semibold transition-colors ${
                i < idx
                  ? "border-primary bg-primary text-primary-foreground"
                  : i === idx
                    ? "border-primary text-primary"
                    : "border-border text-muted-foreground"
              }`}
            >
              {i < idx ? <CheckCircle2 className="h-4 w-4" /> : i + 1}
            </div>
            {i < steps.length - 1 && (
              <div className={`h-px flex-1 ${i < idx ? "bg-primary" : "bg-border"}`} />
            )}
          </div>
        ))}
      </div>
      <div className="mt-2 flex justify-between text-[11px] uppercase tracking-wide text-muted-foreground">
        {steps.map((s) => (
          <span key={s.key} className={s.key === current ? "font-semibold text-foreground" : ""}>
            {s.label}
          </span>
        ))}
      </div>
    </div>
  );
}

function Signup() {
  const navigate = useNavigate();
  const { invite } = useSearch({ from: "/signup" });

  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [inviteCode, setInviteCode] = useState(invite ?? "");
  const [inviteInfo, setInviteInfo] = useState<any>(null);
  const [checkingInvite, setCheckingInvite] = useState(false);
  const [inviteRequired, setInviteRequired] = useState(true);
  const [publicOpen, setPublicOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState<StepKey>("invite");
  const [signedIn, setSignedIn] = useState(false);

  useEffect(() => {
    loadPilotSettings(true)
      .then((s) => {
        const required = !!s.invite_only_registration && !s.public_signup_enabled;
        setPublicOpen(!!s.public_signup_enabled);
        setInviteRequired(required);
        if (!required) setStep("account");
      })
      .catch(() => setInviteRequired(true));
  }, []);

  const steps: { key: StepKey; label: string }[] = [
    ...(inviteRequired ? [{ key: "invite" as const, label: "Invite" }] : []),
    { key: "account", label: "Account" },
    { key: "secure", label: "Secure" },
  ];

  async function checkInvite(code: string) {
    if (!code.trim()) {
      setInviteInfo(null);
      return null;
    }
    setCheckingInvite(true);
    try {
      const r = await validateInviteCode(code.trim());
      setInviteInfo(r);
      if (r?.valid && r?.email && !email) setEmail(r.email);
      return r;
    } catch (e: any) {
      const r = { valid: false, reason: e?.message ?? "invalid" };
      setInviteInfo(r);
      return r;
    } finally {
      setCheckingInvite(false);
    }
  }

  async function handleInviteContinue(e: React.FormEvent) {
    e.preventDefault();
    const v = inviteInfo ?? (await checkInvite(inviteCode));
    if (!v?.valid) {
      toast.error(`Invite ${v?.reason ?? "invalid"}`);
      return;
    }
    setStep("account");
  }

  async function handleCreateAccount(e: React.FormEvent) {
    e.preventDefault();
    if (inviteRequired) {
      const v = inviteInfo ?? (await validateInviteCode(inviteCode.trim()));
      if (!v?.valid) {
        setStep("invite");
        return toast.error(`Invite ${v?.reason ?? "invalid"}`);
      }
    }
    setLoading(true);
    const redirectUrl = `${window.location.origin}/dashboard`;
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: redirectUrl, data: { display_name: displayName } },
    });
    if (error) {
      setLoading(false);
      toast.error(error.message);
      return;
    }

    let hasSession = false;
    if (inviteCode.trim()) {
      const { error: signinErr } = await supabase.auth.signInWithPassword({ email, password });
      if (!signinErr) {
        hasSession = true;
        try {
          await acceptInvite(inviteCode.trim());
        } catch (err: any) {
          toast.error(`Invite redemption failed: ${err?.message ?? "unknown"}`);
        }
      }
    }

    setSignedIn(hasSession);
    setLoading(false);
    toast.success("Account created.");
    setStep("secure");
  }

  return (
    <SiteLayout>
      <div className="container mx-auto flex max-w-md flex-col px-4 py-10 sm:py-16">
        <Card className="p-6 sm:p-8">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-primary">
            <ShieldCheck className="h-4 w-4" /> Canadian fintech pilot
          </div>
          <h1 className="mt-2 text-2xl font-bold text-secondary">
            {step === "secure" ? "Secure your account" : "Create your account"}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {step === "secure"
              ? "Two optional steps to finish setting up."
              : "Join the Canada–Cuba merchant marketplace."}
          </p>

          <Stepper steps={steps} current={step} />

          {inviteRequired && step === "invite" && (
            <div className="mt-5 rounded-md border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">
              We're in <b>internal pilot mode</b>. Registration requires an invite code.
            </div>
          )}
          {publicOpen && step === "account" && (
            <div className="mt-5 rounded-md border border-border bg-muted/40 p-3 text-xs">
              Public signup is open.
            </div>
          )}

          {step === "invite" && (
            <form onSubmit={handleInviteContinue} className="mt-6 space-y-4">
              <div>
                <Label htmlFor="invite">Invite code</Label>
                <Input
                  id="invite"
                  required
                  autoComplete="one-time-code"
                  value={inviteCode}
                  onChange={(e) => {
                    setInviteCode(e.target.value);
                    setInviteInfo(null);
                  }}
                  onBlur={(e) => checkInvite(e.target.value)}
                />
                {checkingInvite && (
                  <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                    <Loader2 className="h-3 w-3 animate-spin" /> Checking invite…
                  </p>
                )}
                {!checkingInvite && inviteInfo && (
                  <div className="mt-2">
                    {inviteInfo.valid ? (
                      <Badge>Valid · {inviteInfo.invite_type}</Badge>
                    ) : (
                      <Badge variant="destructive">Invite {inviteInfo.reason ?? "invalid"}</Badge>
                    )}
                  </div>
                )}
              </div>
              <Button type="submit" className="w-full" disabled={checkingInvite}>
                Continue
              </Button>
            </form>
          )}

          {step === "account" && (
            <form onSubmit={handleCreateAccount} className="mt-6 space-y-4">
              <div>
                <Label htmlFor="name">Full name</Label>
                <Input
                  id="name"
                  required
                  autoComplete="name"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  required
                  autoComplete="email"
                  inputMode="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <p className="mt-1 text-xs text-muted-foreground">Minimum 8 characters.</p>
              </div>
              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? "Creating..." : "Create account"}
              </Button>
              {inviteRequired && (
                <button
                  type="button"
                  onClick={() => setStep("invite")}
                  className="w-full text-center text-xs text-muted-foreground hover:underline"
                >
                  Back to invite code
                </button>
              )}
            </form>
          )}

          {step === "secure" && (
            <div className="mt-6 space-y-3">
              <div className="rounded-md border border-border p-4">
                <div className="flex items-center gap-2 font-medium">
                  <Smartphone className="h-4 w-4 text-primary" /> Verify your phone
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  A one-time SMS code protects deposits and payments. Recommended.
                </p>
                <Button
                  className="mt-3 w-full"
                  onClick={() => navigate({ to: signedIn ? "/verify-phone" : "/login" })}
                >
                  {signedIn ? "Verify phone" : "Log in to verify"}
                </Button>
              </div>

              <div className="rounded-md border border-border p-4">
                <div className="flex items-center gap-2 font-medium">
                  <Wallet className="h-4 w-4 text-primary" /> Connect Phantom wallet
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  Optional. Link and sign with Phantom on devnet — you can always connect later from
                  your wallet page.
                </p>
                <Button
                  variant="outline"
                  className="mt-3 w-full"
                  onClick={() => navigate({ to: signedIn ? "/wallet" : "/login" })}
                >
                  Connect wallet
                </Button>
              </div>

              <Button
                variant="ghost"
                className="w-full"
                onClick={() => navigate({ to: signedIn ? "/dashboard" : "/login" })}
              >
                Connect later — continue
              </Button>
              {!signedIn && (
                <p className="text-center text-xs text-muted-foreground">
                  Check your email to confirm your account, then log in.
                </p>
              )}
            </div>
          )}

          {step !== "secure" && (
            <p className="mt-4 text-center text-sm text-muted-foreground">
              Already have an account?{" "}
              <Link to="/login" className="font-medium text-primary hover:underline">
                Log in
              </Link>
            </p>
          )}
        </Card>
      </div>
    </SiteLayout>
  );
}
