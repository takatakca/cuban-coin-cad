import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { SiteLayout } from "@/components/SiteLayout";
import { RequireAuth } from "@/components/RequireAuth";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
import { Star } from "lucide-react";

const sb = supabase as any;
const CATS = [
  "signup",
  "kyc",
  "deposit",
  "marketplace",
  "order",
  "merchant_dashboard",
  "settlement",
  "solana_pay",
  "general",
  "support_request",
];
const URGENT_HELP_CATS = new Set(["deposit", "order", "kyc", "settlement", "support_request"]);

export const Route = createFileRoute("/feedback")({
  head: () => ({ meta: [{ title: "Pilot feedback — Canada Coin Token" }] }),
  component: () => (
    <RequireAuth>
      <FeedbackPage />
    </RequireAuth>
  ),
});

function FeedbackPage() {
  const { user } = useAuth();
  const [needsHelp, setNeedsHelp] = useState(false);
  const [category, setCategory] = useState("general");
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [mine, setMine] = useState<any[]>([]);
  const [busy, setBusy] = useState(false);

  const effectiveCategory = needsHelp ? "support_request" : category;
  const isUrgent = needsHelp && URGENT_HELP_CATS.has(category);

  async function load() {
    if (!user) return;
    const { data } = await sb
      .from("pilot_feedback")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });
    setMine(data ?? []);
  }
  useEffect(() => {
    load(); /* eslint-disable-next-line */
  }, [user?.id]);

  async function submit() {
    if (!message.trim()) return toast.error("Message is required");
    if (message.length > 2000) return toast.error("Message too long");
    setBusy(true);
    const { error } = await sb.from("pilot_feedback").insert({
      user_id: user!.id,
      category: effectiveCategory,
      rating: needsHelp ? null : rating,
      title: title.trim() || null,
      message: message.trim(),
    });
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success(
      needsHelp
        ? "Support request submitted — we'll follow up soon"
        : "Feedback submitted — thank you",
    );
    setTitle("");
    setMessage("");
    setRating(5);
    setCategory("general");
    setNeedsHelp(false);
    load();
  }

  return (
    <SiteLayout>
      <div className="container mx-auto max-w-3xl px-4 py-12">
        <h1 className="text-3xl font-bold text-secondary">Pilot feedback</h1>
        <p className="mt-1 text-muted-foreground">
          Help us improve. Rate any part of the pilot experience.
        </p>

        <Card className="mt-6 p-6 space-y-4">
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant={!needsHelp ? "default" : "outline"}
              size="sm"
              onClick={() => setNeedsHelp(false)}
            >
              Share feedback
            </Button>
            <Button
              type="button"
              variant={needsHelp ? "default" : "outline"}
              size="sm"
              onClick={() => setNeedsHelp(true)}
            >
              I need help
            </Button>
          </div>

          {isUrgent && (
            <div className="rounded-lg border border-destructive/50 bg-destructive/10 p-3 text-sm text-destructive">
              <strong>Urgent:</strong> For payment or account issues, do not close this tab until
              you receive confirmation. Include order/deposit reference numbers in your message.
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label>{needsHelp ? "Help topic" : "Category"}</Label>
              <Select value={category} onValueChange={setCategory}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {CATS.filter((c) => c !== "support_request").map((c) => (
                    <SelectItem key={c} value={c}>
                      {c.replace(/_/g, " ")}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {!needsHelp && (
              <div>
                <Label>Rating</Label>
                <div className="mt-2 flex gap-1">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setRating(n)}
                      aria-label={`Rate ${n}`}
                    >
                      <Star
                        className={`h-6 w-6 ${n <= rating ? "fill-primary text-primary" : "text-muted-foreground"}`}
                      />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
          <div>
            <Label>{needsHelp ? "Subject" : "Title (optional)"}</Label>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} />
          </div>
          <div>
            <Label>{needsHelp ? "Describe what's happening" : "Message"}</Label>
            <Textarea
              rows={5}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              maxLength={2000}
            />
          </div>
          <Button onClick={submit} disabled={busy}>
            {busy ? "Submitting…" : needsHelp ? "Submit support request" : "Submit feedback"}
          </Button>
        </Card>

        <h2 className="mt-10 text-xl font-semibold text-secondary">Your feedback</h2>
        {mine.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">No feedback submitted yet.</p>
        ) : (
          <div className="mt-4 space-y-3">
            {mine.map((f) => (
              <Card key={f.id} className="p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="capitalize">
                      {f.category.replace(/_/g, " ")}
                    </Badge>
                    <Badge
                      variant={
                        f.status === "resolved"
                          ? "default"
                          : f.status === "dismissed"
                            ? "secondary"
                            : "outline"
                      }
                      className="capitalize"
                    >
                      {f.status}
                    </Badge>
                    <div className="flex">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <Star
                          key={n}
                          className={`h-3.5 w-3.5 ${n <= (f.rating ?? 0) ? "fill-primary text-primary" : "text-muted-foreground/40"}`}
                        />
                      ))}
                    </div>
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {new Date(f.created_at).toLocaleString()}
                  </div>
                </div>
                {f.title && <div className="mt-2 font-medium">{f.title}</div>}
                <p className="mt-1 text-sm whitespace-pre-wrap">{f.message}</p>
              </Card>
            ))}
          </div>
        )}
      </div>
    </SiteLayout>
  );
}
