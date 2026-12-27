/**
 * Canonical CCT adapter -> webhook signature verification.
 *
 * The upstream PSP's native signature must be verified by a separate,
 * trusted backend adapter BEFORE it calls this canonical endpoint.
 * This module is server-only: never import or call it from client UI.
 *
 * HMAC-SHA256(secret, timestamp + "." + exact UTF-8 raw JSON).
 */
export const WEBHOOK_MAX_CLOCK_SKEW_MS = 5 * 60 * 1000;

export function isValidWebhookTimestamp(
  timestamp: string,
  currentTimeMs: number = Date.now(),
): boolean {
  if (!/^\d{10}$/.test(timestamp)) return false;
  const signedTimeMs = Number(timestamp) * 1000;
  return (
    Number.isFinite(currentTimeMs) &&
    Number.isFinite(signedTimeMs) &&
    Math.abs(currentTimeMs - signedTimeMs) <= WEBHOOK_MAX_CLOCK_SKEW_MS
  );
}

export async function verifyCanonicalPaymentSignature(
  secret: string,
  timestamp: string,
  rawBody: string,
  signature: string,
): Promise<boolean> {
  if (
    secret.length < 32 ||
    !/^\d{10}$/.test(timestamp) ||
    !/^sha256=[0-9a-f]{64}$/i.test(signature)
  ) {
    return false;
  }

  const encoder = new TextEncoder();
  const hmacKey = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const expectedBytes = new Uint8Array(
    await crypto.subtle.sign("HMAC", hmacKey, encoder.encode(`${timestamp}.${rawBody}`)),
  );
  const providedHex = signature.slice("sha256=".length).toLowerCase();

  // Keep comparisons branch-independent for valid 64-character signatures.
  let difference = 0;
  for (let i = 0; i < expectedBytes.length; i++) {
    const offset = i * 2;
    difference |= expectedBytes[i] ^ Number.parseInt(providedHex.slice(offset, offset + 2), 16);
  }
  return difference === 0;
}
