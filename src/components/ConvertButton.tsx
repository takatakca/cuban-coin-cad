import { useState } from "react";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

export function ConvertButton({ amount, onDone, label = "Convert CCT → CCPT" }: { amount: number; onDone?: () => void; label?: string }) {
  const [loading, setLoading] = useState(false);
  async function convert() {
    if (amount <= 0) return toast.error("Invalid amount");
    setLoading(true);
    const key = `conv-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const { error } = await supabase.rpc("convert_cct_to_ccpt", {
      p_amount: amount, p_idempotency_key: key,
    });
    setLoading(false);
    if (error) return toast.error(error.message);
    toast.success("Conversion completed");
    onDone?.();
  }
  return (
    <Button onClick={convert} disabled={loading} variant="outline" size="sm">
      {loading ? "Converting…" : label}
    </Button>
  );
}
