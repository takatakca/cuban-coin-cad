import type { ReactNode } from "react";
import { useAuth } from "@/lib/auth";
import { AppShell } from "@/components/app/AppShell";
import { SiteLayout } from "@/components/SiteLayout";

/** Logged-in users get the app shell; guests get the public marketing chrome. */
export function PageFrame({ title, children }: { title: string; children: ReactNode }) {
  const { user } = useAuth();
  if (user) return <AppShell title={title}>{children}</AppShell>;
  return <SiteLayout>{children}</SiteLayout>;
}
