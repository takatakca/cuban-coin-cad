import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { SiteLayout } from "@/components/SiteLayout";
import { RequireAuth } from "@/components/RequireAuth";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { sendPhoneOtp, verifyPhoneOtp } from "@/lib/twilio.functions";
import { toast } from "sonner";
import { ShieldCheck, Phone } from "lucide-react";

export const Route = createFileRoute("/verify-phone")({
  head: () => ({ meta: [{ title: "Verify phone — Canada Coin Token" }] }),
  component: () => (
    <RequireAuth>
      <VerifyPhone />
    </RequireAuth>
  ),
});

function VerifyPhone() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const sendFn = useServerFn(sendPhoneOtp);
  const verifyFn = useServerFn(verifyPhoneOtp);
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [step, setStep] = useState<"enter" | "verify" | "done">("enter");
  const [busy, setBusy] = useState(false);
  const [profile, setProfile] = useState<any>(null);

  useEffect(() => {
    if (!user) return;
    supabase
      .from("profiles")
      .select("phone_verified,phone_verified_at,preferred_phone")
      .eq("id", user.id)
      .maybeSingle()
      .then(({ data }) => {
        setProfile(data);
        if (data?.phone_verified) setStep("done");
        if (data?.preferred_phone) setPhone(data.preferred_phone);
      });
  }, [user]);

  async function send() {
    setBusy(true);
    try {
      await sendFn({ data: { phone } });
      toast.success("Code sent. Check your phone.");
      setStep("verify");
    } catch (e: any) {
      toast.error(e.message ?? "Failed to send code");
    } finally {
      setBusy(false);
    }
  }

  async function verify() {
    setBusy(true);
    try {
      await verifyFn({ data: { phone, code } });
      toast.success("Phone verified");
      setStep("done");
    } catch (e: any) {
      toast.error(e.message ?? "Invalid code");
    } finally {
      setBusy(false);
    }
  }

  return (
    <SiteLayout>
      <div className="container mx-auto max-w-md px-4 py-16">
        <h1 className="text-3xl font-bold text-secondary">Verify your phone</h1>
        <p className="mt-2 text-muted-foreground">
          A verified phone unlocks higher limits and protects your account.
        </p>

        <Card className="mt-6 p-6">
          {step === "done" || profile?.phone_verified ? (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-emerald-700">
                <ShieldCheck className="h-5 w-5" />
                <span className="font-medium">Phone verified</span>
              </div>
              <div className="rounded-lg bg-muted p-3 text-sm">
                <span className="text-muted-foreground">Number: </span>
                <span className="font-mono">{profile?.preferred_phone || phone}</span>
              </div>
              <div className="flex gap-2">
                <Button asChild className="flex-1">
                  <Link to="/dashboard">Back to dashboard</Link>
                </Button>
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => {
                    setStep("enter");
                    setCode("");
                  }}
                >
                  Change number
                </Button>
              </div>
            </div>
          ) : step === "enter" ? (
            <div className="space-y-4">
              <div>
                <Label>Phone (E.164 format)</Label>
                <div className="relative mt-1">
                  <Phone className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    className="pl-9"
                    placeholder="+14165551234"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  Include country code, no spaces.
                </p>
              </div>
              <Button className="w-full" onClick={send} disabled={busy || phone.length < 8}>
                {busy ? "Sending..." : "Send code"}
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="rounded-lg bg-muted p-3 text-sm">
                Code sent to <span className="font-mono">{phone}</span>
              </div>
              <div>
                <Label>Verification code</Label>
                <Input
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                  maxLength={10}
                />
              </div>
              <div className="flex gap-2">
                <Button className="flex-1" onClick={verify} disabled={busy || code.length < 4}>
                  {busy ? "Verifying..." : "Verify"}
                </Button>
                <Button variant="outline" onClick={() => setStep("enter")}>
                  Change number
                </Button>
              </div>
              <Button variant="ghost" size="sm" onClick={send} disabled={busy}>
                Resend code
              </Button>
            </div>
          )}
        </Card>
      </div>
    </SiteLayout>
  );
}
