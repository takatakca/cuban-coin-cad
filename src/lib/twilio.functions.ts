import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

const PhoneSchema = z
  .string()
  .trim()
  .regex(/^\+[1-9]\d{6,14}$/, "Phone must be E.164 format e.g. +14165551234");

function twilioCreds() {
  const sid = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  const verifySid = process.env.TWILIO_VERIFY_SERVICE_SID;
  if (!sid || !token || !verifySid) {
    throw new Error("Twilio is not configured. Contact support.");
  }
  return { sid, token, verifySid, auth: "Basic " + btoa(`${sid}:${token}`) };
}

async function recordFraud(
  userId: string,
  eventType: string,
  severity: "low" | "medium" | "high" | "critical",
  metadata: Record<string, unknown>,
) {
  const { error } = await supabaseAdmin.rpc("record_fraud_event", {
    p_user_id: userId,
    p_event_type: eventType,
    p_severity: severity,
    p_ip: null as unknown as string,
    p_ua: null as unknown as string,
    p_metadata: metadata as never,
  });
  if (error) {
    // If we cannot persist a security event, we cannot safely record a
    // bound phone challenge or enforce the OTP attempt/velocity limits.
    throw new Error("Security audit is unavailable");
  }
}

export const sendPhoneOtp = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ phone: PhoneSchema }).parse(input))
  .handler(async ({ data, context }) => {
    const { userId } = context;
    const { verifySid, auth } = twilioCreds();

    // Rate-limit: count recent OTP requests
    const since = new Date(Date.now() - 10 * 60 * 1000).toISOString();
    const { count, error: limitError } = await supabaseAdmin
      .from("fraud_events")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .eq("event_type", "otp_request")
      .gte("created_at", since);
    if (limitError || count === null) {
      throw new Error("OTP security rate limiting is unavailable");
    }
    if (count >= 5) {
      await recordFraud(userId, "otp_rate_limited", "high", { phone: data.phone });
      throw new Error("Too many OTP requests. Please wait a few minutes.");
    }

    const body = new URLSearchParams({ To: data.phone, Channel: "sms" });
    const res = await fetch(`https://verify.twilio.com/v2/Services/${verifySid}/Verifications`, {
      method: "POST",
      headers: { Authorization: auth, "Content-Type": "application/x-www-form-urlencoded" },
      body,
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      await recordFraud(userId, "otp_send_failed", "medium", {
        phone: data.phone,
        status: res.status,
        error: json,
      });
      throw new Error(json?.message || "Could not send code");
    }
    await recordFraud(userId, "otp_request", "low", { phone: data.phone });
    return { status: json.status as string };
  });

export const verifyPhoneOtp = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) =>
    z
      .object({
        phone: PhoneSchema,
        code: z
          .string()
          .trim()
          .regex(/^\d{4,10}$/),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    const { userId } = context;
    const { verifySid, auth } = twilioCreds();

    // A correct code alone must not verify an arbitrary phone for an
    // unrelated signed-in account. Require a successful recent SMS send
    // for this exact (user, phone) tuple in the trusted server audit.
    const since = new Date(Date.now() - 10 * 60 * 1000).toISOString();
    const { count: sends, error: challengeError } = await supabaseAdmin
      .from("fraud_events")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .eq("event_type", "otp_request")
      .contains("metadata", { phone: data.phone })
      .gte("created_at", since);
    if (challengeError || sends === null || sends === 0) {
      throw new Error("No recent phone verification was requested for this account");
    }

    const { count: failures, error: attemptsError } = await supabaseAdmin
      .from("fraud_events")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .eq("event_type", "otp_verify_failed")
      .gte("created_at", since);
    if (attemptsError || failures === null) {
      throw new Error("OTP attempt limiting is unavailable");
    }
    if (failures >= 5) {
      throw new Error("Too many verification attempts. Please wait.");
    }

    const body = new URLSearchParams({ To: data.phone, Code: data.code });
    const res = await fetch(
      `https://verify.twilio.com/v2/Services/${verifySid}/VerificationCheck`,
      {
        method: "POST",
        headers: { Authorization: auth, "Content-Type": "application/x-www-form-urlencoded" },
        body,
      },
    );
    const json = await res.json().catch(() => ({}));
    if (!res.ok || json.status !== "approved") {
      await recordFraud(userId, "otp_verify_failed", "medium", { phone: data.phone });
      throw new Error("Invalid or expired code");
    }
    const { error } = await supabaseAdmin.rpc("mark_phone_verified", {
      p_user_id: userId,
      p_phone: data.phone,
    });
    if (error) throw new Error(error.message);
    return { verified: true };
  });
