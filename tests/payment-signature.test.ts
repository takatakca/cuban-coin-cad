import { describe, expect, test } from "bun:test";
import {
  isValidWebhookTimestamp,
  verifyCanonicalPaymentSignature,
  WEBHOOK_MAX_CLOCK_SKEW_MS,
} from "../src/lib/payment-signature";

const secret = "cct-test-secret-with-at-least-thirty-two-characters";
const event = '{"event_id":"evt-001","event_type":"payment.confirmed","amount":125}';

async function sign(timestamp: string, payload: string, signingSecret = secret) {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(signingSecret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const digest = await crypto.subtle.sign("HMAC", key, encoder.encode(`${timestamp}.${payload}`));
  return (
    "sha256=" + Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("")
  );
}

describe("canonical CCT webhook security", () => {
  test("accepts only exact raw bytes signed by the trusted adapter", async () => {
    const timestamp = "1792000000";
    const signature = await sign(timestamp, event);
    expect(await verifyCanonicalPaymentSignature(secret, timestamp, event, signature)).toBe(true);
    expect(await verifyCanonicalPaymentSignature(secret, timestamp, event + " ", signature)).toBe(
      false,
    );
    expect(
      await verifyCanonicalPaymentSignature(
        secret,
        timestamp,
        event.replace("125", "500"),
        signature,
      ),
    ).toBe(false);
    expect(await verifyCanonicalPaymentSignature(secret, "1792000001", event, signature)).toBe(
      false,
    );
    expect(
      await verifyCanonicalPaymentSignature(secret + "mismatch", timestamp, event, signature),
    ).toBe(false);
  });

  test("rejects malformed and short secrets/signatures", async () => {
    const timestamp = "1792000000";
    const signature = await sign(timestamp, event);
    expect(await verifyCanonicalPaymentSignature("short", timestamp, event, signature)).toBe(false);
    expect(await verifyCanonicalPaymentSignature(secret, timestamp, event, "sha256=bad")).toBe(
      false,
    );
    expect(await verifyCanonicalPaymentSignature(secret, "abc", event, signature)).toBe(false);
    expect(
      await verifyCanonicalPaymentSignature(
        secret,
        timestamp,
        event,
        signature.replace("sha256=", "sha1="),
      ),
    ).toBe(false);
  });

  test("enforces five-minute bounded freshness including future timestamps", () => {
    const base = 1_792_000_000_000;
    const timestamp = String(base / 1000);
    expect(isValidWebhookTimestamp(timestamp, base)).toBe(true);
    expect(isValidWebhookTimestamp(timestamp, base + WEBHOOK_MAX_CLOCK_SKEW_MS)).toBe(true);
    expect(isValidWebhookTimestamp(timestamp, base - WEBHOOK_MAX_CLOCK_SKEW_MS)).toBe(true);
    expect(isValidWebhookTimestamp(timestamp, base + WEBHOOK_MAX_CLOCK_SKEW_MS + 1)).toBe(false);
    expect(isValidWebhookTimestamp(timestamp, base - WEBHOOK_MAX_CLOCK_SKEW_MS - 1)).toBe(false);
    expect(isValidWebhookTimestamp("not-time", base)).toBe(false);
    expect(isValidWebhookTimestamp(timestamp, Number.NaN)).toBe(false);
  });
});
