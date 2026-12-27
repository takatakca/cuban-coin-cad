import { useEffect, type ReactNode } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useAuth, type AppRole } from "@/lib/auth";

export function RequireAuth({ children, role }: { children: ReactNode; role?: AppRole }) {
  const { user, loading, hasRole } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (loading) return;
    if (!user) navigate({ to: "/login" });
    else if (role && !hasRole(role)) navigate({ to: "/dashboard" });
  }, [loading, user, role, hasRole, navigate]);

  if (loading || !user) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center text-muted-foreground">
        Loading…
      </div>
    );
  }
  if (role && !hasRole(role)) return null;
  return <>{children}</>;
}
