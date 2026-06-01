import { createFileRoute } from "@tanstack/react-router";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

export const Route = createFileRoute("/api/webhooks/payments/$provider")({
  server: {
    handlers: {
      POST: async ({ request, params }) => {
        const provider = params.provider;
        let payload: any = {};
        try { payload = await request.json(); } catch { /* allow empty */ }

        // Verify provider is registered & active
        const { data: prov } = await supabaseAdmin
          .from("payment_providers")
          .select("status")
          .eq("provider_name", provider)
          .maybeSingle();

        if (!prov || prov.status !== "active") {
          await supabaseAdmin.from("payment_webhook_events").insert({
            provider_name: provider,
            event_type: payload?.event_type ?? null,
            external_event_id: payload?.event_id ?? null,
            external_payment_id: payload?.payment_id ?? null,
            payload,
            status: "ignored",
            error_message: "Provider not active",
          });
          return new Response(JSON.stringify({ status: "ignored" }), {
            status: 202,
            headers: { "Content-Type": "application/json" },
          });
        }

        // Ingest via RPC (handles matching, fraud flags, auto-confirm gate)
        const { data, error } = await supabaseAdmin.rpc("ingest_payment_webhook", {
          p_provider: provider,
          p_event_type: payload?.event_type ?? null,
          p_external_event_id: payload?.event_id ?? null,
          p_external_payment_id: payload?.payment_id ?? null,
          p_payload: payload,
          p_reference: payload?.reference ?? payload?.memo ?? null,
          p_amount: payload?.amount != null ? Number(payload.amount) : (undefined as unknown as number),
          p_sender_email: payload?.sender_email ?? null,
        });

        if (error) {
          return new Response(JSON.stringify({ error: error.message }), {
            status: 500,
            headers: { "Content-Type": "application/json" },
          });
        }

        return new Response(JSON.stringify({ status: "ok", event_id: data }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      },
    },
  },
});
