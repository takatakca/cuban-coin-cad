import { supabase } from "@/integrations/supabase/client";

const sb = supabase as any;

export type PilotSettings = {
  pilot_mode_enabled: boolean;
  public_signup_enabled: boolean;
  invite_only_registration: boolean;
  max_pilot_users: number;
  max_pilot_merchants: number;
  pilot_deposits_enabled: boolean;
  pilot_settlements_enabled: boolean;
  pilot_solana_pay_enabled: boolean;
};

const DEFAULTS: PilotSettings = {
  pilot_mode_enabled: true,
  public_signup_enabled: false,
  invite_only_registration: true,
  max_pilot_users: 25,
  max_pilot_merchants: 10,
  pilot_deposits_enabled: true,
  pilot_settlements_enabled: false,
  pilot_solana_pay_enabled: true,
};

let cache: PilotSettings | null = null;
let cacheAt = 0;

export async function loadPilotSettings(force = false): Promise<PilotSettings> {
  if (!force && cache && Date.now() - cacheAt < 30_000) return cache;
  const { data } = await sb.from("platform_settings").select("key,value");
  const out: any = { ...DEFAULTS };
  (data ?? []).forEach((r: any) => {
    if (r.key in out) out[r.key] = r.value;
  });
  cache = out;
  cacheAt = Date.now();
  return out;
}

export async function validateInviteCode(code: string) {
  const { data, error } = await sb.rpc("validate_invite_code", { p_code: code });
  if (error) throw error;
  return Array.isArray(data) ? data[0] : data;
}

export async function acceptInvite(code: string) {
  const { data, error } = await sb.rpc("accept_invite", { p_code: code });
  if (error) throw error;
  return data as string;
}
