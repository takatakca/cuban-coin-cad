import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { SiteLayout } from "@/components/SiteLayout";
import { RequireAuth } from "@/components/RequireAuth";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { useAuth } from "@/lib/auth";
import { fetchActivityItem, humanStatus, statusTone, type ActivityItem } from "@/lib/activity";
import { formatDateTime, formatToken } from "@/lib/money";
import { CircleCheck, Clock, Download, LifeBuoy, TriangleAlert } from "lucide-react";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/activity/$transactionId")({
  head: () => ({
    meta: [
      { title: "Receipt — Canada Coin Token" },
      {
        name: "description",
        content:
          "A full receipt for this transaction: amount, token, merchant, reference and status.",
      },
      { property: "og:title", content: "Receipt — Canada Coin Token" },
      {
        property: "og:description",
        content: "Full transaction receipt with amount, merchant, reference and status.",
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: () => (
    <RequireAuth>
      <Receipt />
    </RequireAuth>
  ),
});

function Receipt() {
  const { transactionId } = Route.useParams();
  const { user } = useAuth();
  const [item, setItem] = useState<ActivityItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    let cancelled = false;
    if (!user?.id) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setLoadError(false);
    setItem(null);
    fetchActivityItem(user.id, transactionId)
      .then((result) => {
        if (!cancelled) setItem(result);
      })
      .catch(() => {
        if (!cancelled) setLoadError(true);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [user?.id, transactionId, retryCount]);

  function download() {
    if (!item) return;
    const lines = [
      "Canada Coin Token — Transaction receipt",
      `Status: ${humanStatus(item.status)}`,
      `Type: ${item.title}`,
      `Amount: ${formatToken(item.amount, item.token)}`,
      item.merchant ? `Merchant: ${item.merchant}` : "",
      `Date: ${formatDateTime(item.createdAt)}`,
      `Reference: ${item.reference}`,
    ].filter(Boolean);
    const blob = new Blob([lines.join("\n")], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `receipt-${item.reference}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const tone = item ? statusTone(item.status) : "review";

  return (
    <SiteLayout>
      <div className="container mx-auto max-w-xl px-4 py-8 sm:py-12">
        {loading ? (
          <Skeleton className="h-80 w-full" />
        ) : loadError ? (
          <Card role="alert" className="p-8 text-center">
            <h1 className="text-lg font-semibold text-foreground">
              Receipt temporarily unavailable
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              The transaction service could not be reached. No receipt status has been confirmed.
            </p>
            <Button variant="outline" className="mt-5" onClick={() => setRetryCount((n) => n + 1)}>
              Try again
            </Button>
          </Card>
        ) : !item ? (
          <Card className="p-8 text-center">
            <h1 className="text-lg font-semibold text-foreground">Receipt not available</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              We couldn't find this transaction on your account.
            </p>
            <Button asChild className="mt-5">
              <Link to="/activity">Back to activity</Link>
            </Button>
          </Card>
        ) : (
          <>
            <Card className="overflow-hidden p-0">
              <div className="flex flex-col items-center border-b bg-surface px-6 py-8 text-center">
                <span
                  className={cn(
                    "grid h-12 w-12 place-items-center rounded-full",
                    tone === "ok"
                      ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40"
                      : tone === "bad"
                        ? "bg-destructive/10 text-destructive"
                        : "bg-amber-50 text-amber-700 dark:bg-amber-950/30",
                  )}
                >
                  {tone === "ok" ? (
                    <CircleCheck className="h-6 w-6" />
                  ) : tone === "bad" ? (
                    <TriangleAlert className="h-6 w-6" />
                  ) : (
                    <Clock className="h-6 w-6" />
                  )}
                </span>
                <h1 className="mt-4 text-lg font-semibold text-foreground">
                  {humanStatus(item.status)}
                </h1>
                <p className="mt-1 text-3xl font-bold tabular-nums text-foreground">
                  {formatToken(item.amount, item.token)}
                </p>
                {item.secondary && (
                  <p className="mt-1 text-sm text-muted-foreground">{item.secondary}</p>
                )}
              </div>

              <dl className="grid gap-2 px-6 py-6 text-sm">
                <Row label="Transaction type" value={item.title} />
                {item.merchant && <Row label="Merchant" value={item.merchant} />}
                <Row label="Token" value={item.token} />
                <Row label="Date and time" value={formatDateTime(item.createdAt)} />
                <Row label="Reference" value={item.reference} mono />
                {typeof item.raw["method"] === "string" && (
                  <Row label="Payment method" value={String(item.raw["method"])} />
                )}
                {typeof item.raw["order_id"] === "string" && (
                  <Row label="Order" value={String(item.raw["order_id"])} mono />
                )}
                {typeof item.raw["signature"] === "string" && (
                  <Row label="Blockchain reference" value={String(item.raw["signature"])} mono />
                )}
              </dl>

              <Separator />
              <div className="flex flex-col gap-2 px-6 py-5 sm:flex-row">
                <Button variant="outline" className="flex-1" onClick={download}>
                  <Download className="mr-2 h-4 w-4" /> Download receipt
                </Button>
                <Button variant="outline" className="flex-1" asChild>
                  <Link to="/disputes">Report a problem</Link>
                </Button>
                <Button variant="outline" className="flex-1" asChild>
                  <Link to="/feedback">
                    <LifeBuoy className="mr-2 h-4 w-4" /> Get support
                  </Link>
                </Button>
              </div>
            </Card>

            <Button variant="ghost" className="mt-4 w-full" asChild>
              <Link to="/activity">Back to activity</Link>
            </Button>
          </>
        )}
      </div>
    </SiteLayout>
  );
}

function Row({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-dashed py-2 last:border-0">
      <dt className="text-muted-foreground">{label}</dt>
      <dd
        className={cn(
          "break-all text-right font-medium text-foreground",
          mono && "font-mono text-xs",
        )}
      >
        {value}
      </dd>
    </div>
  );
}
