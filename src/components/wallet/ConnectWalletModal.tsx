import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { StepSequence } from "@/components/flow/StepSequence";
import { Check, Loader2, ShieldAlert, Wallet } from "lucide-react";

export type ConnectStep = "choose" | "signing" | "linked";

export function ConnectWalletModal({
  open,
  onOpenChange,
  step,
  address,
  busy,
  onConnect,
  onSkip,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  step: ConnectStep;
  address?: string | null;
  busy?: boolean;
  onConnect: () => void;
  onSkip: () => void;
}) {
  const [detected, setDetected] = useState(false);
  const [scanning, setScanning] = useState(true);

  useEffect(() => {
    if (!open) return;
    setScanning(true);
    const w = window as unknown as {
      phantom?: { solana?: { isPhantom?: boolean } };
      solana?: { isPhantom?: boolean };
    };
    const found = !!(w.phantom?.solana?.isPhantom || w.solana?.isPhantom);
    const t = setTimeout(() => {
      setDetected(found);
      setScanning(false);
    }, 900);
    return () => clearTimeout(t);
  }, [open]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[440px]">
        <DialogHeader>
          <DialogTitle className="text-[13px] font-bold uppercase tracking-[0.14em]">
            Connect a wallet
          </DialogTitle>
        </DialogHeader>

        {step === "linked" ? (
          <div className="py-4 text-center">
            <span className="cc-ring-in mx-auto grid h-14 w-14 place-items-center rounded-full bg-success-soft text-success">
              <Check className="h-6 w-6" />
            </span>
            <div className="mt-4 text-lg font-semibold text-foreground">Wallet connected</div>
            {address && (
              <div className="cc-num mt-1 text-sm text-muted-foreground">
                {address.slice(0, 6)}…{address.slice(-6)}
              </div>
            )}
            <Button className="mt-5 w-full" onClick={() => onOpenChange(false)}>
              Done
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="cc-hairline flex items-center gap-3 rounded-2xl border bg-surface p-4">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-navy text-secondary-foreground">
                <Wallet className="h-5 w-5" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="font-semibold text-foreground">Phantom</div>
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  {scanning ? (
                    <>
                      <Loader2 className="h-3 w-3 animate-spin" /> Looking for your wallet…
                    </>
                  ) : detected ? (
                    <>
                      <span className="h-1.5 w-1.5 rounded-full bg-success" /> Ready in this browser
                    </>
                  ) : (
                    "Not found in this browser"
                  )}
                </div>
              </div>
              <span className="cc-label shrink-0">Devnet</span>
            </div>

            {busy || step === "signing" ? (
              <StepSequence
                className="cc-hairline rounded-2xl border bg-surface p-4"
                steps={[
                  "Wallet detected",
                  "Preparing a secure connection",
                  "Waiting for your signature",
                  "Verifying ownership",
                ]}
                running
              />
            ) : (
              <p className="text-sm text-muted-foreground">
                Link your Phantom wallet to verify ownership and use supported Solana pilot
                features. Connecting is optional — your account works fully without it.
              </p>
            )}

            <Button className="w-full" onClick={onConnect} disabled={busy}>
              {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {step === "signing" ? "Request signature" : "Connect Phantom"}
            </Button>
            <Button variant="ghost" className="w-full" onClick={onSkip}>
              Continue without external wallet
            </Button>

            <p className="flex items-start gap-2 rounded-xl bg-warning-soft p-3 text-[12px] leading-snug text-foreground">
              <ShieldAlert className="mt-px h-4 w-4 shrink-0 text-warning" />
              Canada Coin Token will never ask for your recovery phrase or private key.
            </p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
