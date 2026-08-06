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

export const Route = createFileRoute("/signup")({
  head: () => ({ meta: [{ title: "Sign up — Canada Coin Token" }] }),
  validateSearch: (s: Record<string, unknown>): { invite?: string } =>
    typeof s.invite === "string" ? { invite: s.invite } : {},
  component: Signup,
});

function Signup() {
  const navigate = useNavigate();
  const { invite } = useSearch({ from: "/signup" });
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [inviteCode, setInviteCode] = useState(invite ?? "");
  const [inviteInfo, setInviteInfo] = useState<any>(null);
  const [inviteRequired, setInviteRequired] = useState(true);
  const [publicOpen, setPublicOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadPilotSettings(true).then((s) => {
      setPublicOpen(!!s.public_signup_enabled);
      setInviteRequired(!!s.invite_only_registration && !s.public_signup_enabled);
    });
  }, []);

  async function checkInvite(code: string) {
    if (!code) { setInviteInfo(null); return; }
    try {
      const r = await validateInviteCode(code.trim());
      setInviteInfo(r);
      if (r?.valid && r?.email && !email) setEmail(r.email);
    } catch (e: any) {
      setInviteInfo({ valid: false, reason: e?.message ?? "invalid" });
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (inviteRequired) {
      if (!inviteCode.trim()) return toast.error("Invite code required during pilot.");
      const v = inviteInfo ?? (await validateInviteCode(inviteCode.trim()));
      if (!v?.valid) return toast.error(`Invite ${v?.reason ?? "invalid"}`);
    }
    setLoading(true);
    const redirectUrl = `${window.location.origin}/dashboard`;
    const { error } = await supabase.auth.signUp({
      email, password,
      options: { emailRedirectTo: redirectUrl, data: { display_name: displayName } },
    });
    if (error) { setLoading(false); toast.error(error.message); return; }

    // Try to sign in immediately to get a session for accept_invite.
    if (inviteCode.trim()) {
      const { error: signinErr } = await supabase.auth.signInWithPassword({ email, password });
      if (!signinErr) {
        try { await acceptInvite(inviteCode.trim()); } catch (err: any) {
          toast.error(`Invite redemption failed: ${err?.message ?? "unknown"}`);
        }
      }
    }

    setLoading(false);
    toast.success("Account created. Check your email to confirm if required, then log in.");
    navigate({ to: "/login" });
  }

  return (
    <SiteLayout>
      <div className="container mx-auto flex max-w-md flex-col px-4 py-16">
        <Card className="p-8">
          <h1 className="text-2xl font-bold text-secondary">Create your account</h1>
          <p className="mt-1 text-sm text-muted-foreground">Join the Canada–Cuba marketplace.</p>
          {inviteRequired && (
            <div className="mt-3 rounded-md border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">
              We're in <b>internal pilot mode</b>. Registration requires an invite code.
            </div>
          )}
          {publicOpen && (
            <div className="mt-3 rounded-md border border-border bg-muted/40 p-3 text-xs">Public signup is open.</div>
          )}
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {inviteRequired && (
              <div>
                <Label htmlFor="invite">Invite code</Label>
                <Input id="invite" required value={inviteCode}
                  onChange={(e) => { setInviteCode(e.target.value); setInviteInfo(null); }}
                  onBlur={(e) => checkInvite(e.target.value)} />
                {inviteInfo && (
                  <div className="mt-1">
                    {inviteInfo.valid
                      ? <Badge>Valid · {inviteInfo.invite_type}</Badge>
                      : <Badge variant="destructive">Invite {inviteInfo.reason ?? "invalid"}</Badge>}
                  </div>
                )}
              </div>
            )}
            <div>
              <Label htmlFor="name">Full name</Label>
              <Input id="name" required value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="password">Password</Label>
              <Input id="password" type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} />
              <p className="mt-1 text-xs text-muted-foreground">Minimum 8 characters.</p>
            </div>
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? "Creating..." : "Create account"}
            </Button>
          </form>
          <p className="mt-4 text-center text-sm text-muted-foreground">
            Already have an account?{" "}
            <Link to="/login" className="font-medium text-primary hover:underline">Log in</Link>
          </p>
        </Card>
      </div>
    </SiteLayout>
  );
}
