import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { SiteLayout } from "@/components/SiteLayout";
import { RequireAuth } from "@/components/RequireAuth";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { Mail, Phone, KeyRound, Smartphone, ShieldAlert, ShieldCheck } from "lucide-react";

export const Route = createFileRoute("/security")({
  head: () => ({ meta: [{ title: "Security — Canada Coin Token" }] }),
  component: () => (
    <RequireAuth>
      <Security />
    </RequireAuth>
  ),
});

function Security() {
  const { user } = useAuth();
  const [profile, setProfile] = useState<any>(null);
  const [kyc, setKyc] = useState<any>(null);

  useEffect(() => {
    if (!user) return;
    (async () => {
      const [{ data: p }, { data: k }] = await Promise.all([
        supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
        supabase.from("kyc_cases").select("status,risk_level").eq("user_id", user.id).maybeSingle(),
      ]);
      setProfile(p);
      setKyc(k);
    })();
  }, [user]);

  const emailVerified = !!user?.email_confirmed_at || profile?.email_verified;
  const phoneVerified = !!profile?.phone_verified;
  const blocked = kyc?.risk_level === "blocked";

  return (
    <SiteLayout>
      <div className="container mx-auto max-w-3xl px-4 py-12">
        <h1 className="text-3xl font-bold text-secondary">Security</h1>
        <p className="mt-2 text-muted-foreground">Manage how you sign in and protect your wallet.</p>

        {blocked && (
          <Card className="mt-6 flex items-start gap-3 border-destructive/40 bg-destructive/10 p-4">
            <ShieldAlert className="mt-0.5 h-5 w-5 text-destructive" />
            <div className="text-sm">
              <div className="font-semibold text-destructive">Account locked</div>
              <div className="text-muted-foreground">Compliance has restricted activity on this account.</div>
            </div>
          </Card>
        )}

        <div className="mt-6 grid gap-4">
          <Row
            icon={<Mail className="h-5 w-5" />}
            title="Email"
            value={user?.email}
            verified={!!emailVerified}
            action={!emailVerified && <span className="text-xs text-muted-foreground">Check your inbox to confirm.</span>}
          />
          <Row
            icon={<Phone className="h-5 w-5" />}
            title="Phone"
            value={profile?.preferred_phone || "Not set"}
            verified={phoneVerified}
            action={
              <Button asChild size="sm" variant={phoneVerified ? "outline" : "default"}>
                <Link to="/verify-phone">{phoneVerified ? "Change" : "Verify phone"}</Link>
              </Button>
            }
          />
          <Row
            icon={<KeyRound className="h-5 w-5" />}
            title="Two-factor authentication"
            value="Coming soon"
            verified={false}
            action={<Badge variant="outline">Planned</Badge>}
          />
          <Row
            icon={<Smartphone className="h-5 w-5" />}
            title="Active devices & sessions"
            value="Single-device session"
            verified={false}
            action={<Badge variant="outline">Planned</Badge>}
          />
        </div>
      </div>
    </SiteLayout>
  );
}

function Row({ icon, title, value, verified, action }: any) {
  return (
    <Card className="flex items-center gap-4 p-4">
      <div className="flex h-10 w-10 items-center justify-center rounded-md bg-muted text-secondary">{icon}</div>
      <div className="flex-1">
        <div className="flex items-center gap-2">
          <span className="font-medium text-secondary">{title}</span>
          {verified ? (
            <Badge className="gap-1 bg-emerald-100 text-emerald-800 hover:bg-emerald-100">
              <ShieldCheck className="h-3 w-3" /> Verified
            </Badge>
          ) : (
            <Badge variant="outline">Not verified</Badge>
          )}
        </div>
        <div className="text-sm text-muted-foreground">{value}</div>
      </div>
      <div>{action}</div>
    </Card>
  );
}
