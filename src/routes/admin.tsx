import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { SiteLayout } from "@/components/SiteLayout";
import { RequireAuth } from "@/components/RequireAuth";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export const Route = createFileRoute("/admin")({
  head: () => ({ meta: [{ title: "Admin — Canada Coin Token" }] }),
  component: () => (
    <RequireAuth role="admin">
      <Admin />
    </RequireAuth>
  ),
});

function Admin() {
  const [deposits, setDeposits] = useState<any[]>([]);
  const [merchants, setMerchants] = useState<any[]>([]);
  const [audit, setAudit] = useState<any[]>([]);

  async function load() {
    const [d, m, a] = await Promise.all([
      supabase.from("fiat_deposits").select("*").order("created_at", { ascending: false }).limit(50),
      supabase.from("merchants").select("*").order("created_at", { ascending: false }).limit(50),
      supabase.from("admin_audit_logs").select("*").order("created_at", { ascending: false }).limit(50),
    ]);
    setDeposits(d.data ?? []);
    setMerchants(m.data ?? []);
    setAudit(a.data ?? []);
  }

  useEffect(() => { load(); }, []);

  async function confirmDeposit(id: string) {
    const { error } = await supabase.rpc("confirm_deposit", { p_deposit_id: id });
    if (error) toast.error(error.message);
    else { toast.success("Deposit confirmed and CCT credited"); load(); }
  }

  async function approveMerchant(id: string) {
    const { error } = await supabase.rpc("approve_merchant", { p_merchant_id: id });
    if (error) toast.error(error.message);
    else { toast.success("Merchant approved"); load(); }
  }

  return (
    <SiteLayout>
      <div className="container mx-auto px-4 py-12">
        <h1 className="text-3xl font-bold text-secondary">Admin console</h1>
        <p className="mt-1 text-muted-foreground">Manage deposits, merchants, and view the audit log.</p>

        <Tabs defaultValue="deposits" className="mt-8">
          <TabsList>
            <TabsTrigger value="deposits">Deposits ({deposits.filter(d => d.status !== "confirmed").length})</TabsTrigger>
            <TabsTrigger value="merchants">Merchants ({merchants.filter(m => m.status === "pending").length})</TabsTrigger>
            <TabsTrigger value="audit">Audit log</TabsTrigger>
          </TabsList>

          <TabsContent value="deposits" className="mt-6">
            <Card className="p-6">
              {deposits.length === 0 ? <p className="text-muted-foreground">No deposits yet.</p> : (
                <table className="w-full text-sm">
                  <thead className="text-left text-xs uppercase text-muted-foreground">
                    <tr><th className="py-2">Reference</th><th>Amount</th><th>CCT</th><th>Status</th><th></th></tr>
                  </thead>
                  <tbody>
                    {deposits.map((d) => (
                      <tr key={d.id} className="border-t border-border">
                        <td className="py-3 font-mono text-xs">{d.reference_code}</td>
                        <td>{d.fiat_amount} {d.fiat_currency}</td>
                        <td>{Number(d.token_amount).toFixed(2)}</td>
                        <td><Badge variant={d.status === "confirmed" ? "default" : "secondary"} className="capitalize">{d.status.replace(/_/g, " ")}</Badge></td>
                        <td className="text-right">
                          {d.status !== "confirmed" && (
                            <Button size="sm" onClick={() => confirmDeposit(d.id)}>Confirm</Button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </Card>
          </TabsContent>

          <TabsContent value="merchants" className="mt-6">
            <Card className="p-6">
              {merchants.length === 0 ? <p className="text-muted-foreground">No applications.</p> : (
                <table className="w-full text-sm">
                  <thead className="text-left text-xs uppercase text-muted-foreground">
                    <tr><th className="py-2">Business</th><th>Country</th><th>Contact</th><th>Status</th><th></th></tr>
                  </thead>
                  <tbody>
                    {merchants.map((m) => (
                      <tr key={m.id} className="border-t border-border">
                        <td className="py-3 font-medium">{m.business_name}</td>
                        <td>{m.country}</td>
                        <td className="text-xs">{m.contact_email}</td>
                        <td><Badge variant={m.status === "approved" ? "default" : "secondary"} className="capitalize">{m.status}</Badge></td>
                        <td className="text-right">
                          {m.status === "pending" && (
                            <Button size="sm" onClick={() => approveMerchant(m.id)}>Approve</Button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </Card>
          </TabsContent>

          <TabsContent value="audit" className="mt-6">
            <Card className="p-6">
              {audit.length === 0 ? <p className="text-muted-foreground">No actions logged.</p> : (
                <ul className="divide-y divide-border text-sm">
                  {audit.map((a) => (
                    <li key={a.id} className="py-3">
                      <div className="font-medium">{a.action}</div>
                      <div className="text-xs text-muted-foreground">{new Date(a.created_at).toLocaleString()} · {a.target_table}/{a.target_id}</div>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </TabsContent>
        </Tabs>

        <Card className="mt-8 border-dashed border-primary/40 bg-accent p-6">
          <h3 className="font-semibold text-secondary">Need to grant admin access?</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            The first admin must be created from your Lovable Cloud database by inserting a row into <code className="rounded bg-background px-1">user_roles</code> with role = 'admin' for your user_id. After that, admins can grant roles via SQL or future admin UI.
          </p>
        </Card>
      </div>
    </SiteLayout>
  );
}
