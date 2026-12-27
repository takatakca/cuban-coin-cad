import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";
import { Copy } from "lucide-react";

const sb = supabase as any;

export function PilotTemplatesSection({ invites }: { invites: any[] }) {
  const [templates, setTemplates] = useState<any[]>([]);
  const [selected, setSelected] = useState<any | null>(null);
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [inviteId, setInviteId] = useState<string>("");

  async function load() {
    const { data } = await sb.from("pilot_message_templates").select("*").order("template_type");
    setTemplates(data ?? []);
    if (!selected && data?.length) pick(data[0]);
  }
  useEffect(() => {
    load(); /* eslint-disable-next-line */
  }, []);

  function pick(t: any) {
    setSelected(t);
    setSubject(t.subject);
    setBody(t.body);
  }

  async function save() {
    if (!selected) return;
    const u = (await sb.auth.getUser()).data.user?.id;
    const { error } = await sb
      .from("pilot_message_templates")
      .update({ subject, body, updated_by: u, updated_at: new Date().toISOString() })
      .eq("id", selected.id);
    if (error) return toast.error(error.message);
    toast.success("Template saved");
    load();
  }

  function render(text: string) {
    const inv = invites.find((i) => i.id === inviteId);
    const code = inv?.invite_code ?? "{{invite_code}}";
    const signupUrl = `${window.location.origin}/signup?invite=${encodeURIComponent(code)}`;
    return text.replace(/\{\{invite_code\}\}/g, code).replace(/\{\{signup_url\}\}/g, signupUrl);
  }

  function copyRendered() {
    navigator.clipboard.writeText(`${render(subject)}\n\n${render(body)}`);
    toast.success("Message copied");
  }

  const pendingInvites = invites.filter((i) => i.status === "pending");

  return (
    <Card className="p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-lg font-semibold text-secondary">Invite message templates</h3>
        <div className="flex flex-wrap items-center gap-2">
          <div className="w-56">
            <Select
              value={selected?.id ?? ""}
              onValueChange={(id) => pick(templates.find((t) => t.id === id))}
            >
              <SelectTrigger>
                <SelectValue placeholder="Template" />
              </SelectTrigger>
              <SelectContent>
                {templates.map((t) => (
                  <SelectItem key={t.id} value={t.id}>
                    {t.template_type}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="w-56">
            <Select value={inviteId} onValueChange={setInviteId}>
              <SelectTrigger>
                <SelectValue placeholder="Insert invite code…" />
              </SelectTrigger>
              <SelectContent>
                {pendingInvites.length === 0 && (
                  <SelectItem value="_none" disabled>
                    No pending invites
                  </SelectItem>
                )}
                {pendingInvites.map((i) => (
                  <SelectItem key={i.id} value={i.id}>
                    {i.invite_code} · {i.invite_type} · {i.email || i.phone || "—"}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {selected && (
        <div className="mt-4 space-y-3">
          <div>
            <Label>Subject</Label>
            <Input value={subject} onChange={(e) => setSubject(e.target.value)} />
          </div>
          <div>
            <Label>Body</Label>
            <Textarea rows={10} value={body} onChange={(e) => setBody(e.target.value)} />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button onClick={save}>Save template</Button>
            <Button variant="outline" onClick={copyRendered}>
              <Copy className="mr-1 h-4 w-4" />
              Copy invite message
            </Button>
          </div>
          <div className="rounded-lg border border-border bg-muted/40 p-3 text-xs">
            <div className="font-semibold">Preview</div>
            <div className="mt-1">
              <span className="text-muted-foreground">Subject:</span> {render(subject)}
            </div>
            <pre className="mt-2 whitespace-pre-wrap font-sans">{render(body)}</pre>
          </div>
        </div>
      )}
    </Card>
  );
}
