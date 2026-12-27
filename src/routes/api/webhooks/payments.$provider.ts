import { createFileRoute } from "@tanstack/react-router";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import type { Json } from "@/integrations/supabase/types";
import { isValidWebhookTimestamp, verifyCanonicalPaymentSignature } from "@/lib/payment-signature";

/**
 * Only our trusted payment adapter may call this endpoint. The adapter MUST
 * verify the upstream bank/PSP's native signature before normalizing an event.
 *
 * Canonical signature: HMAC-SHA256(secret, timestamp + "." + rawJSON)
 * Headers: x-cct-timestamp (Unix seconds), x-cct-signature (sha256=<hex>)
 * Secret: PAYMENT_WEBHOOK_SECRET_<PROVIDER> (server-only, minimum 32 chars).
 *
 * Do not rely on a provider_name or payload field as authentication.
 */
const MAX_BODY_BYTES = 64 * 1024;

function json(data: Record<string, unknown>, status: number): Response {
  return Response.json(data, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

async function verifySignedBody(
  request: Request,
  provider: string,
): Promise<{ ok: true; body: string } | { ok: false; response: Response }> {
  const secret = process.env[`PAYMENT_WEBHOOK_SECRET_${provider.toUpperCase()}`];
  // Fail closed, including for unconfigured providers.
  if (!secret || secret.length < 32) {
    console.error(`[payments] Webhook secret not configured for ${provider}`);
    return { ok: false, response: json({ error: "Webhook integration unavailable" }, 503) };
  }

  const rawLength = request.headers.get("content-length");
  if (rawLength && (!Number.isFinite(Number(rawLength)) || Number(rawLength) > MAX_BODY_BYTES)) {
    return { ok: false, response: json({ error: "Payload too large" }, 413) };
  }
  if (!(request.headers.get("content-type") ?? "").toLowerCase().includes("application/json")) {
    return { ok: false, response: json({ error: "Expected JSON" }, 415) };
  }

  const timestamp = request.headers.get("x-cct-timestamp") ?? "";
  const signature = request.headers.get("x-cct-signature") ?? "";
  if (!/^\d{10}$/.test(timestamp) || !/^sha256=[0-9a-f]{64}$/i.test(signature)) {
    return { ok: false, response: json({ error: "Invalid webhook signature" }, 401) };
  }
  if (!isValidWebhookTimestamp(timestamp)) {
    return { ok: false, response: json({ error: "Expired webhook signature" }, 401) };
  }

  const body = await request.text();
  if (new TextEncoder().encode(body).byteLength > MAX_BODY_BYTES) {
    return { ok: false, response: json({ error: "Payload too large" }, 413) };
  }

  const authenticated = await verifyCanonicalPaymentSignature(secret, timestamp, body, signature);
  if (!authenticated) {
    return { ok: false, response: json({ error: "Invalid webhook signature" }, 401) };
  }
  return { ok: true, body };
}

export const Route = createFileRoute("/api/webhooks/payments/$provider")({
  server: {
    handlers: {
      POST: async ({ request, params }) => {
        const provider = params.provider;
        if (!/^[a-z][a-z0-9_]{1,39}$/.test(provider)) {
          return json({ error: "Invalid provider" }, 404);
        }

        const verified = await verifySignedBody(request, provider);
        if (!verified.ok) return verified.response;

        let payload: Record<string, unknown>;
        try {
          const parsed: unknown = JSON.parse(verified.body);
          if (!parsed || Array.isArray(parsed) || typeof parsed !== "object")
            throw new Error("Invalid payload");
          payload = parsed as Record<string, unknown>;
        } catch {
          return json({ error: "Invalid JSON payload" }, 400);
        }

        const eventId = payload.event_id;
        const reference = payload.reference ?? payload.memo;
        const paymentId = payload.payment_id;
        const amount = payload.amount;
        if (
          typeof eventId !== "string" ||
          eventId.length < 1 ||
          eventId.length > 128 ||
          typeof reference !== "string" ||
          reference.length < 1 ||
          reference.length > 128 ||
          typeof amount !== "number" ||
          !Number.isFinite(amount) ||
          amount <= 0 ||
          (paymentId !== undefined && (typeof paymentId !== "string" || paymentId.length > 128))
        ) {
          return json({ error: "Invalid payment event" }, 400);
        }

        // Only a verified, completed funding event may reach the crediting RPC.
        // Native provider event names must be mapped by the trusted adapter.
        if (payload.event_type !== "payment.confirmed") {
          return json({ status: "ignored", reason: "Unsupported event type" }, 202);
        }

        const { data: prov, error: providerError } = await supabaseAdmin
          .from("payment_providers")
          .select("status")
          .eq("provider_name", provider)
          .maybeSingle();

        if (providerError) return json({ error: "Unable to verify provider status" }, 503);
        if (!prov || prov.status !== "active") {
          return json({ status: "ignored", reason: "Provider is not active" }, 202);
        }

        // Idempotency and atomic credit protections must ALSO be enforced by
        // the database migration; an HTTP retry is never proof of new funds.
        const { data, error } = await supabaseAdmin.rpc("ingest_payment_webhook", {
          p_provider: provider,
          p_event_type: "payment.confirmed",
          p_external_event_id: eventId,
          p_external_payment_id: (typeof paymentId === "string" ? paymentId : null) as string,
          p_payload: payload as Json,
          p_reference: reference,
          p_amount: amount,
          p_sender_email: (typeof payload.sender_email === "string"
            ? payload.sender_email
            : null) as string,
        });

        if (error) {
          // Concurrent HTTP retries hit the UNIQUE(provider_name, event ID)
          // index. A byte-compatible business event has ALREADY been stored:
          // acknowledge it without granting a second deposit credit.
          // Other constraint failures (including duplicate credit attempts
          // under a DIFFERENT event ID) must never be masked as success.
          if (error.code === "23505") {
            const { data: existing, error: lookupError } = await supabaseAdmin
              .from("payment_webhook_events")
              .select("id,payload")
              .eq("provider_name", provider)
              .eq("external_event_id", eventId)
              .maybeSingle();

            const previous = existing?.payload;
            const sameFinancialEvent =
              !lookupError &&
              previous &&
              !Array.isArray(previous) &&
              typeof previous === "object" &&
              previous.event_id === eventId &&
              previous.event_type === "payment.confirmed" &&
              (previous.reference ?? previous.memo) === reference &&
              previous.amount === amount &&
              (previous.payment_id ?? null) === (paymentId ?? null) &&
              (previous.sender_email ?? null) === (payload.sender_email ?? null);
            if (sameFinancialEvent && existing) {
              return json({ status: "duplicate", event_id: existing.id }, 200);
            }
            if (existing) {
              // Same provider ID with changed amount/reference/identity.
              return json({ error: "Conflicting duplicate payment event" }, 409);
            }
          }

          // Never expose database error text or sensitive account details.
          console.error("[payments] Verified event ingestion failed", {
            provider,
            code: error.code,
          });
          return json({ error: "Unable to process payment event" }, 500);
        }

        return json({ status: "ok", event_id: data }, 200);
      },
    },
  },
});
