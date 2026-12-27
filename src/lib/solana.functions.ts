import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import nacl from "tweetnacl";
import bs58 from "bs58";

const NETWORK = () => process.env.SOLANA_NETWORK || "devnet";

export const requestWalletNonce = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ address: z.string().min(32).max(64) }).parse)
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: res, error } = await supabase.rpc("link_solana_wallet" as any, {
      p_address: data.address,
    });
    if (error) throw new Error(error.message);
    const payload = res as { nonce: string; message: string; id: string };
    return { nonce: payload.nonce, message: payload.message, userId };
  });

export const verifyWalletSignature = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({
      address: z.string().min(32).max(64),
      signature: z.string().min(1),
      message: z.string().min(1),
    }).parse,
  )
  .handler(async ({ data, context }) => {
    const { userId } = context;
    // Look up the stored nonce for this user+address
    const { data: link, error: linkErr } = await supabaseAdmin
      .from("solana_wallet_links" as any)
      .select("nonce, nonce_issued_at")
      .eq("user_id", userId)
      .eq("wallet_address", data.address)
      .maybeSingle();
    if (linkErr || !link) throw new Error("Wallet link not found. Request a nonce first.");
    const nonce = (link as any).nonce as string | null;
    if (!nonce) throw new Error("No active nonce. Request verification again.");
    const issuedAt = Date.parse(String((link as any).nonce_issued_at ?? ""));
    const age = Date.now() - issuedAt;
    if (!Number.isFinite(age) || age < -60 * 1000 || age > 10 * 60 * 1000) {
      throw new Error("Wallet verification challenge expired. Request a new nonce.");
    }
    const expected = `Canada Coin Token verification: ${nonce}`;
    if (data.message !== expected) throw new Error("Message mismatch.");

    let pub: Uint8Array;
    let sig: Uint8Array;
    try {
      pub = bs58.decode(data.address);
      sig = bs58.decode(data.signature);
    } catch {
      throw new Error("Invalid base58 encoding.");
    }
    if (pub.length !== 32 || sig.length !== 64) {
      throw new Error("Invalid wallet public key or signature length.");
    }
    const ok = nacl.sign.detached.verify(new TextEncoder().encode(data.message), sig, pub);
    if (!ok) {
      await supabaseAdmin.rpc("record_fraud_event" as any, {
        p_user_id: userId,
        p_event_type: "wallet_signature_invalid",
        p_severity: "medium",
        p_ip: null,
        p_ua: null,
        p_metadata: { address: data.address },
      });
      throw new Error("Signature verification failed.");
    }
    // The database atomically consumes *this exact verified nonce*.
    // A fresh challenge issued between read and write must invalidate
    // the old signature rather than accidentally verify the new nonce.
    const { error: vErr } = await supabaseAdmin.rpc("mark_solana_wallet_verified" as any, {
      p_user_id: userId,
      p_address: data.address,
      p_nonce: nonce,
    });
    if (vErr) throw new Error(vErr.message);
    return { ok: true, network: NETWORK() };
  });

export const adminLogSolanaSync = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({
      targetUserId: z.string().uuid(),
      token: z.enum(["CCT", "CCPT"]),
      amount: z.number().positive(),
      toAddress: z.string().min(32).max(64),
    }).parse,
  )
  .handler(async ({ data, context }) => {
    const { userId } = context;
    if (NETWORK() !== "devnet") {
      throw new Error("Only the Solana devnet pilot is supported");
    }
    // verify admin
    const { data: isAdmin } = await supabaseAdmin
      .from("user_roles")
      .select("role")
      .eq("user_id", userId)
      .eq("role", "admin")
      .maybeSingle();
    if (!isAdmin) throw new Error("Forbidden");
    // This is only an internal *pending request*. No network transaction
    // was submitted or verified, so never invent a signature/explorer link.
    const { data: id, error } = await supabaseAdmin.rpc("record_solana_transaction" as any, {
      p_user_id: data.targetUserId,
      p_token: data.token,
      p_signature: null,
      p_type: "sync",
      p_amount: data.amount,
      p_from: process.env.SOLANA_TREASURY_PUBLIC_KEY || null,
      p_to: data.toAddress,
      p_status: "pending",
      p_explorer: null,
      p_metadata: { note: "Pending internal devnet sync request; no chain transaction verified" },
    });
    if (error) throw new Error(error.message);
    await supabaseAdmin.from("admin_audit_logs").insert({
      admin_user_id: userId,
      action: "solana_sync",
      target_table: "solana_transactions",
      target_id: id as any,
      details: { token: data.token, amount: data.amount, to: data.toAddress },
    });
    return { id, status: "pending" as const };
  });
