import type { ReactNode } from "react";
import { SiteLayout } from "@/components/SiteLayout";

export function LegalPage({
  title,
  updated,
  children,
}: {
  title: string;
  updated?: string;
  children: ReactNode;
}) {
  return (
    <SiteLayout>
      <div className="container mx-auto max-w-3xl px-4 py-12">
        <h1 className="text-3xl font-bold text-secondary">{title}</h1>
        {updated && <p className="mt-1 text-xs text-muted-foreground">Last updated: {updated}</p>}
        <div className="mt-2 rounded-md border border-amber-300/60 bg-amber-50 px-3 py-2 text-xs text-amber-900">
          This document is provided for informational purposes only and does not constitute legal
          advice. Canada Coin Token is a closed-loop merchant utility platform. Final terms are
          subject to legal review before public launch.
        </div>
        <article className="prose prose-sm mt-8 max-w-none text-foreground [&_h2]:mt-8 [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-secondary [&_p]:mt-3 [&_p]:leading-relaxed [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:pl-6 [&_li]:mt-1">
          {children}
        </article>
      </div>
    </SiteLayout>
  );
}
