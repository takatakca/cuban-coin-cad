import { createFileRoute } from "@tanstack/react-router";

/**
 * Public, non-sensitive process-liveness endpoint for deployment verification.
 * Deliberately does NOT claim the finance database, PSP, or payout rails are
 * ready. Those require the separate live SQL/role and compliance gates.
 *
 * The SHA is injected at build time via VITE_CCT_RELEASE_SHA by GitHub Actions.
 */
export const Route = createFileRoute("/api/health")({
  server: {
    handlers: {
      GET: () =>
        Response.json(
          {
            status: "ok",
            service: "canada-coin-token",
            release: import.meta.env.VITE_CCT_RELEASE_SHA || "unverified",
            checks: {
              http: "ok",
              financial_database: "not_checked",
              payment_providers: "not_checked",
            },
          },
          {
            status: 200,
            headers: {
              "Cache-Control": "no-store, max-age=0",
              "X-Content-Type-Options": "nosniff",
            },
          },
        ),
    },
  },
});
