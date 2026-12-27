import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { SiteLayout } from "@/components/SiteLayout";
import { RequireAuth } from "@/components/RequireAuth";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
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
import { ShieldCheck, ShieldAlert, Clock, FileText } from "lucide-react";

export const Route = createFileRoute("/kyc")({
  head: () => ({ meta: [{ title: "Identity Verification — Canada Coin Token" }] }),
  component: () => (
    <RequireAuth>
      <Kyc />
    </RequireAuth>
  ),
});

const SOURCES = [
  "Salary / employment",
  "Self-employed / business",
  "Savings",
  "Investment income",
  "Family support",
  "Other",
];

function statusBadge(status?: string) {
  const map: Record<string, { v: any; label: string }> = {
    not_started: { v: "secondary", label: "Not started" },
    pending: { v: "outline", label: "Pending review" },
    in_review: { v: "outline", label: "In review" },
    approved: { v: "default", label: "Approved" },
    rejected: { v: "destructive", label: "Rejected" },
    expired: { v: "secondary", label: "Expired" },
  };
  const m = map[status ?? "not_started"];
  return <Badge variant={m.v}>{m.label}</Badge>;
}

function Kyc() {
  const { user } = useAuth();
  const [kyc, setKyc] = useState<any>(null);
  const [docs, setDocs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<any>({
    legal_first_name: "",
    legal_last_name: "",
    date_of_birth: "",
    country: "CA",
    province_state: "",
    city: "",
    address_line1: "",
    address_line2: "",
    postal_code: "",
    phone: "",
    email: "",
    occupation: "",
    source_of_funds: SOURCES[0],
    expected_monthly_volume: "500",
  });

  async function load() {
    if (!user) return;
    setLoading(true);
    const [{ data: k }, { data: d }] = await Promise.all([
      supabase.from("kyc_cases").select("*").eq("user_id", user.id).maybeSingle(),
      supabase
        .from("kyc_documents")
        .select("*")
        .eq("user_id", user.id)
        .order("uploaded_at", { ascending: false }),
    ]);
    setKyc(k);
    setDocs(d ?? []);
    if (k && (k.status === "pending" || k.status === "in_review" || k.status === "approved")) {
      setForm((f: any) => ({ ...f, ...k, date_of_birth: k.date_of_birth ?? "" }));
    } else if (user.email) {
      setForm((f: any) => ({ ...f, email: user.email }));
    }
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, [user]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const { error } = await supabase.rpc("submit_kyc_case", { p_data: form });
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success("KYC submitted for review");
    load();
  }

  async function addDocPlaceholder(document_type: string) {
    if (!user) return;
    const { error } = await supabase.from("kyc_documents").insert({
      user_id: user.id,
      kyc_case_id: kyc?.id,
      document_type,
      file_name: `${document_type}-placeholder.pdf`,
    });
    if (error) return toast.error(error.message);
    toast.success("Document marked as uploaded (placeholder)");
    load();
  }

  if (loading)
    return (
      <SiteLayout>
        <div className="container py-16 text-muted-foreground">Loading...</div>
      </SiteLayout>
    );

  const status = kyc?.status ?? "not_started";
  const locked = status === "pending" || status === "in_review" || status === "approved";

  return (
    <SiteLayout>
      <div className="container mx-auto max-w-3xl px-4 py-12">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-secondary">Identity verification</h1>
            <p className="mt-1 text-muted-foreground">
              Required to unlock higher limits and Cuba marketplace purchases.
            </p>
          </div>
          {statusBadge(status)}
        </div>

        {status === "approved" && (
          <Card className="mt-6 flex items-start gap-3 border-primary/30 bg-accent p-4">
            <ShieldCheck className="mt-0.5 h-5 w-5 text-primary" />
            <div className="text-sm">
              Your identity is verified. Higher purchase limits are active.
            </div>
          </Card>
        )}
        {status === "rejected" && (
          <Card className="mt-6 flex items-start gap-3 border-destructive/40 bg-destructive/10 p-4">
            <ShieldAlert className="mt-0.5 h-5 w-5 text-destructive" />
            <div className="text-sm">
              <div className="font-semibold text-destructive">Verification rejected</div>
              <div className="text-muted-foreground">
                {kyc?.rejection_reason ?? "Please review your information and resubmit."}
              </div>
            </div>
          </Card>
        )}
        {(status === "pending" || status === "in_review") && (
          <Card className="mt-6 flex items-start gap-3 border-border bg-muted p-4">
            <Clock className="mt-0.5 h-5 w-5 text-muted-foreground" />
            <div className="text-sm">
              Your verification is pending. Larger purchases are temporarily locked.
            </div>
          </Card>
        )}

        <Card className="mt-6 p-6">
          <h2 className="text-lg font-semibold text-secondary">Personal information</h2>
          <form onSubmit={submit} className="mt-4 grid gap-4 sm:grid-cols-2">
            <Field
              label="Legal first name"
              v={form.legal_first_name}
              on={(x) => setForm({ ...form, legal_first_name: x })}
              req
              disabled={locked}
            />
            <Field
              label="Legal last name"
              v={form.legal_last_name}
              on={(x) => setForm({ ...form, legal_last_name: x })}
              req
              disabled={locked}
            />
            <Field
              label="Date of birth"
              type="date"
              v={form.date_of_birth}
              on={(x) => setForm({ ...form, date_of_birth: x })}
              req
              disabled={locked}
            />
            <div>
              <Label>Country</Label>
              <Select
                value={form.country}
                onValueChange={(v) => setForm({ ...form, country: v })}
                disabled={locked}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="CA">Canada</SelectItem>
                  <SelectItem value="US">United States</SelectItem>
                  <SelectItem value="CU">Cuba</SelectItem>
                  <SelectItem value="OTHER">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Field
              label="Province / State"
              v={form.province_state}
              on={(x) => setForm({ ...form, province_state: x })}
              disabled={locked}
            />
            <Field
              label="City"
              v={form.city}
              on={(x) => setForm({ ...form, city: x })}
              req
              disabled={locked}
            />
            <Field
              label="Address line 1"
              v={form.address_line1}
              on={(x) => setForm({ ...form, address_line1: x })}
              req
              disabled={locked}
              className="sm:col-span-2"
            />
            <Field
              label="Address line 2"
              v={form.address_line2}
              on={(x) => setForm({ ...form, address_line2: x })}
              disabled={locked}
              className="sm:col-span-2"
            />
            <Field
              label="Postal code"
              v={form.postal_code}
              on={(x) => setForm({ ...form, postal_code: x })}
              req
              disabled={locked}
            />
            <Field
              label="Phone"
              v={form.phone}
              on={(x) => setForm({ ...form, phone: x })}
              req
              disabled={locked}
            />
            <Field
              label="Email"
              type="email"
              v={form.email}
              on={(x) => setForm({ ...form, email: x })}
              req
              disabled={locked}
            />
            <Field
              label="Occupation"
              v={form.occupation}
              on={(x) => setForm({ ...form, occupation: x })}
              req
              disabled={locked}
            />
            <div className="sm:col-span-2">
              <Label>Source of funds</Label>
              <Select
                value={form.source_of_funds}
                onValueChange={(v) => setForm({ ...form, source_of_funds: v })}
                disabled={locked}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {SOURCES.map((s) => (
                    <SelectItem key={s} value={s}>
                      {s}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Field
              label="Expected monthly volume (CAD)"
              type="number"
              v={form.expected_monthly_volume}
              on={(x) => setForm({ ...form, expected_monthly_volume: x })}
              disabled={locked}
            />
            <div className="sm:col-span-2">
              <Button type="submit" className="w-full" disabled={saving || locked}>
                {locked
                  ? "Submitted"
                  : saving
                    ? "Submitting..."
                    : status === "rejected"
                      ? "Resubmit verification"
                      : "Submit verification"}
              </Button>
            </div>
          </form>
        </Card>

        <Card className="mt-6 p-6">
          <h2 className="text-lg font-semibold text-secondary">Required documents</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Upload placeholders. Real upload coming soon.
          </p>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            {[
              { type: "government_id", label: "Government ID" },
              { type: "proof_of_address", label: "Proof of address" },
              { type: "selfie", label: "Selfie verification" },
            ].map((d) => {
              const existing = docs.find((x) => x.document_type === d.type);
              return (
                <Card key={d.type} className="p-4">
                  <div className="flex items-center gap-2 text-sm font-medium">
                    <FileText className="h-4 w-4 text-muted-foreground" />
                    {d.label}
                  </div>
                  <div className="mt-2 text-xs text-muted-foreground">
                    {existing ? (
                      <Badge variant="outline" className="capitalize">
                        {existing.status}
                      </Badge>
                    ) : (
                      "Not uploaded"
                    )}
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    className="mt-3 w-full"
                    onClick={() => addDocPlaceholder(d.type)}
                    disabled={!!existing}
                  >
                    {existing ? "Uploaded" : "Upload placeholder"}
                  </Button>
                </Card>
              );
            })}
          </div>
        </Card>
      </div>
    </SiteLayout>
  );
}

function Field({
  label,
  v,
  on,
  type = "text",
  req,
  disabled,
  className,
}: {
  label: string;
  v: string;
  on: (x: string) => void;
  type?: string;
  req?: boolean;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <div className={className}>
      <Label>
        {label}
        {req && " *"}
      </Label>
      <Input
        type={type}
        required={req}
        value={v ?? ""}
        onChange={(e) => on(e.target.value)}
        disabled={disabled}
      />
    </div>
  );
}
