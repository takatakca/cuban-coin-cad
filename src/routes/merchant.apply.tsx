import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { SiteLayout } from "@/components/SiteLayout";
import { RequireAuth } from "@/components/RequireAuth";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export const Route = createFileRoute("/merchant/apply")({
  head: () => ({ meta: [{ title: "Become a merchant — Canada Coin Token" }] }),
  component: () => (
    <RequireAuth>
      <Apply />
    </RequireAuth>
  ),
});

function Apply() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [desc, setDesc] = useState("");
  const [country, setCountry] = useState<"CA" | "CU">("CA");
  const [contactEmail, setContactEmail] = useState("");
  const [contactPhone, setContactPhone] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    setSubmitting(true);
    const { error } = await supabase.from("merchants").insert({
      owner_user_id: user.id,
      business_name: name,
      description: desc,
      country,
      contact_email: contactEmail,
      contact_phone: contactPhone,
      status: "pending",
    });
    setSubmitting(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Application submitted. We'll review and email you.");
    navigate({ to: "/dashboard" });
  }

  return (
    <SiteLayout>
      <div className="container mx-auto max-w-2xl px-4 py-16">
        <h1 className="text-3xl font-bold text-secondary">Become a merchant</h1>
        <p className="mt-2 text-muted-foreground">
          Apply to accept CCT/CCPT for your business. We review every application for compliance.
        </p>
        <Card className="mt-8 p-8">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="name">Business name</Label>
              <Input id="name" required value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div>
              <Label htmlFor="desc">Description</Label>
              <Textarea id="desc" rows={4} required value={desc} onChange={(e) => setDesc(e.target.value)} />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label>Country</Label>
                <Select value={country} onValueChange={(v) => setCountry(v as any)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="CA">Canada</SelectItem>
                    <SelectItem value="CU">Cuba</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="email">Contact email</Label>
                <Input id="email" type="email" required value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} />
              </div>
            </div>
            <div>
              <Label htmlFor="phone">Contact phone</Label>
              <Input id="phone" required value={contactPhone} onChange={(e) => setContactPhone(e.target.value)} />
            </div>
            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting ? "Submitting..." : "Submit application"}
            </Button>
          </form>
        </Card>
      </div>
    </SiteLayout>
  );
}
