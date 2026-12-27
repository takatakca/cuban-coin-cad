import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { SiteLayout } from "@/components/SiteLayout";
import { RequireAuth } from "@/components/RequireAuth";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
  const [f, setF] = useState({
    legal_business_name: "",
    trade_name: "",
    description: "",
    business_type: "Retail",
    country: "CA" as "CA" | "CU" | "US" | "OTHER",
    city: "",
    business_address: "",
    contact_name: "",
    contact_email: "",
    contact_phone: "",
    cuba_listing: false,
  });
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    setSubmitting(true);
    const { data: m, error } = await supabase
      .from("merchants")
      .insert({
        owner_user_id: user.id,
        business_name: f.trade_name || f.legal_business_name,
        legal_business_name: f.legal_business_name,
        trade_name: f.trade_name,
        description: f.description,
        business_type: f.business_type,
        country: f.country,
        city: f.city,
        business_address: f.business_address,
        contact_name: f.contact_name,
        contact_email: f.contact_email,
        contact_phone: f.contact_phone,
        status: "pending",
      })
      .select()
      .single();
    if (error) {
      setSubmitting(false);
      return toast.error(error.message);
    }
    if (f.cuba_listing && m) {
      await supabase.from("merchant_documents").insert({
        merchant_id: m.id,
        document_type: "cuba_request_note",
        file_name: "cuba-listing-request.txt",
      });
    }
    setSubmitting(false);
    toast.success("Application submitted. We'll review and email you.");
    navigate({ to: "/merchant" });
  }

  return (
    <SiteLayout>
      <div className="container mx-auto max-w-2xl px-4 py-16">
        <h1 className="text-3xl font-bold text-secondary">Become a merchant</h1>
        <p className="mt-2 text-muted-foreground">
          Apply to accept CCT for your business. Every application goes through compliance review.
        </p>
        <Card className="mt-8 p-8">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Label>Legal business name *</Label>
                <Input
                  required
                  value={f.legal_business_name}
                  onChange={(e) => setF({ ...f, legal_business_name: e.target.value })}
                />
              </div>
              <div className="sm:col-span-2">
                <Label>Trade name (DBA)</Label>
                <Input
                  value={f.trade_name}
                  onChange={(e) => setF({ ...f, trade_name: e.target.value })}
                />
              </div>
              <div className="sm:col-span-2">
                <Label>What do you sell? *</Label>
                <Textarea
                  rows={3}
                  required
                  value={f.description}
                  onChange={(e) => setF({ ...f, description: e.target.value })}
                />
              </div>
              <div>
                <Label>Business type</Label>
                <Select
                  value={f.business_type}
                  onValueChange={(v) => setF({ ...f, business_type: v })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {["Retail", "Restaurant", "Services", "Travel", "Remittance", "Other"].map(
                      (x) => (
                        <SelectItem key={x} value={x}>
                          {x}
                        </SelectItem>
                      ),
                    )}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Country</Label>
                <Select value={f.country} onValueChange={(v) => setF({ ...f, country: v as any })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="CA">Canada</SelectItem>
                    <SelectItem value="CU">Cuba</SelectItem>
                    <SelectItem value="US">United States</SelectItem>
                    <SelectItem value="OTHER">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>City *</Label>
                <Input
                  required
                  value={f.city}
                  onChange={(e) => setF({ ...f, city: e.target.value })}
                />
              </div>
              <div>
                <Label>Business address *</Label>
                <Input
                  required
                  value={f.business_address}
                  onChange={(e) => setF({ ...f, business_address: e.target.value })}
                />
              </div>
              <div>
                <Label>Contact name *</Label>
                <Input
                  required
                  value={f.contact_name}
                  onChange={(e) => setF({ ...f, contact_name: e.target.value })}
                />
              </div>
              <div>
                <Label>Contact email *</Label>
                <Input
                  type="email"
                  required
                  value={f.contact_email}
                  onChange={(e) => setF({ ...f, contact_email: e.target.value })}
                />
              </div>
              <div>
                <Label>Contact phone *</Label>
                <Input
                  required
                  value={f.contact_phone}
                  onChange={(e) => setF({ ...f, contact_phone: e.target.value })}
                />
              </div>
            </div>
            <Card className="flex items-start gap-3 border-dashed p-4">
              <Checkbox
                id="cuba"
                checked={f.cuba_listing}
                onCheckedChange={(v) => setF({ ...f, cuba_listing: !!v })}
              />
              <Label htmlFor="cuba" className="text-sm font-normal text-muted-foreground">
                I want to be listed in the Cuba marketplace. I understand admin approval and
                additional due diligence is required.
              </Label>
            </Card>
            <Card className="border-dashed p-4 text-xs text-muted-foreground">
              After submission you'll be able to upload business documents (registration, ID, etc.)
              from your merchant dashboard.
            </Card>
            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting ? "Submitting..." : "Submit application"}
            </Button>
          </form>
        </Card>
      </div>
    </SiteLayout>
  );
}
