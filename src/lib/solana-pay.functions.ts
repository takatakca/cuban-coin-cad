import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import bs58 from "bs58";

// Lightweight base58 pubkey validator — @solana/web3.js is not imported here because
// its transitive `rpc-websockets` dependency lacks worker-runtime export conditions
// and breaks the nitro/workers bundle.
function isValidPubkey(addr: string): boolean {
  try {
    const bytes = bs58.decode(addr);
    return bytes.length === 32;
  } catch {
    return false;
  }
}
function randomReference(): string {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return bs58.encode(bytes);
}

function buildSolanaPayUrl(opts: {
  recipient: string;
  amount: number | string;
  splToken: string;
  reference: string;
  label: string;
  message: string;
  memo: string;
}): string {
  const p = new URLSearchParams();
  p.set("amount", String(opts.amount));
  p.set("spl-token", opts.splToken);
  p.set("reference", opts.reference);
  p.set("label", opts.label);
  p.set("message", opts.message);
  p.set("memo", opts.memo);
  return `solana:${opts.recipient}?${p.toString()}`;
}

const NETWORK = () => process.env.SOLANA_NETWORK || "devnet";
const TREASURY = () => process.env.SOLANA_TREASURY_PUBLIC_KEY || "";

async function getMintForToken(token: "CCT" | "CCPT"): Promise<string | null> {
  const env = token === "CCT" ? process.env.SOLANA_CCT_MINT_ADDRESS : process.env.SOLANA_CCPT_MINT_ADDRESS;
  if (env) return env;
  const { data } = await supabaseAdmin
    .from("solana_token_mints" as any)
    .select("mint_address")
    .eq("token_symbol", token)
    .eq("status", "active")
    .maybeSingle();
  return (data as any)?.mint_address ?? null;
}

export const createSolanaPayRequest = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ orderId: z.string().uuid() }).parse)
  .handler(async ({ data, context }) => {
    const { userId } = context;
    // Load order
    const { data: order, error: oErr } = await supabaseAdmin
      .from("orders")
      .select("id, customer_user_id, merchant_id, total_cct, status")
      .eq("id", data.orderId)
      .maybeSingle();
    if (oErr || !order) throw new Error("Order not found");
    if (order.customer_user_id !== userId) throw new Error("Forbidden");
    if (order.status !== "pending") throw new Error("Order not payable");

    // Merchant: country + solana wallet
    const { data: merchant } = await supabaseAdmin
      .from("merchants")
      .select("country, cuba_redemption_allowed, solana_wallet_address, solana_wallet_verified")
      .eq("id", order.merchant_id)
      .maybeSingle();
    if (!merchant) throw new Error("Merchant not found");

    const token: "CCT" | "CCPT" = merchant.country === "CU" ? "CCPT" : "CCT";
    if (token === "CCPT" && !merchant.cuba_redemption_allowed) {
      throw new Error("Merchant not authorized for Cuba redemption");
    }
    const mint = await getMintForToken(token);
    if (!mint) throw new Error(`No active ${token} mint configured`);

    const recipientStr = (merchant.solana_wallet_address && merchant.solana_wallet_verified)
      ? merchant.solana_wallet_address
      : TREASURY();
    if (!recipientStr) throw new Error("No recipient wallet available (treasury not configured)");

    const { Keypair, PublicKey } = await import("@solana/web3.js");
    try {
      new PublicKey(recipientStr);
      new PublicKey(mint);
    } catch {
      throw new Error("Invalid recipient/mint configuration");
    }

    const reference = Keypair.generate().publicKey.toBase58();
    const url = buildSolanaPayUrl({
      recipient: recipientStr,
      amount: order.total_cct,
      splToken: mint,
      reference,
      label: "Canada Coin Token CA",
      message: `Order ${order.id.slice(0, 8)} payment`,
      memo: order.id,
    });

    // Direct insert via service role; ownership validated above.
    const { data: ins, error: insErr } = await supabaseAdmin
      .from("solana_payment_requests" as any)
      .insert({
        order_id: order.id,
        user_id: userId,
        merchant_id: order.merchant_id,
        token_symbol: token,
        amount: order.total_cct,
        recipient_address: recipientStr,
        mint_address: mint,
        reference_key: reference,
        solana_pay_url: url,
        network: NETWORK(),
      })
      .select("id")
      .single();
    if (insErr) throw new Error(insErr.message);
    return {
      id: (ins as any).id,
      url,
      reference,
      network: NETWORK(),
      token,
      amount: order.total_cct,
      recipient: recipientStr,
      mint,
    };
  });

export const adminConfirmSolanaPayment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({
      requestId: z.string().uuid(),
      signature: z.string().min(20).max(120),
      overrideExpiry: z.boolean().optional(),
    }).parse,
  )
  .handler(async ({ data, context }) => {
    const { supabase } = context;
    const { error } = await supabase.rpc("admin_confirm_solana_payment" as any, {
      p_request_id: data.requestId,
      p_signature: data.signature,
      p_override_expiry: data.overrideExpiry ?? false,
    });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const adminMarkSolanaPayment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({
      requestId: z.string().uuid(),
      status: z.enum(["failed", "expired", "pending"]),
      notes: z.string().max(500).optional(),
    }).parse,
  )
  .handler(async ({ data, context }) => {
    const { supabase } = context;
    const { error } = await supabase.rpc("admin_mark_solana_payment" as any, {
      p_request_id: data.requestId,
      p_status: data.status,
      p_notes: data.notes ?? null,
    });
    if (error) throw new Error(error.message);
    return { ok: true };
  });
