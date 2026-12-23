import { CircleAlertIcon, CircleCheckIcon, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Breadcrumbs } from "@/components/breadcrumbs";

/** Title block of every page: breadcrumbs, the h1, and the page's main action as children. */
export function PageHeader({
  crumbs = [],
  title,
  description,
  children,
}: {
  crumbs?: { label: string; href?: string }[];
  title: string;
  description?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div className="grid min-w-0 gap-1">
        {crumbs.length > 0 && <Breadcrumbs crumbs={crumbs} />}
        <h1 className="text-2xl font-semibold text-balance wrap-anywhere">{title}</h1>
        {description && <p className="max-w-prose text-sm text-muted-foreground">{description}</p>}
      </div>
      {children}
    </header>
  );
}

export function EmptyState({ icon: Icon, title, children }: { icon: LucideIcon; title: string; children?: ReactNode }) {
  return (
    <div className="grid justify-items-center gap-1 px-4 py-10 text-center text-sm">
      <Icon aria-hidden className="mb-2 size-8 text-muted-foreground" />
      <p className="font-medium">{title}</p>
      {children && <p className="text-muted-foreground">{children}</p>}
    </div>
  );
}

/** One label and value inside a <dl>. */
export function Info({ label, value }: { label: string; value: string | null }) {
  return (
    <div className="grid gap-0.5">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="font-medium tabular-nums wrap-anywhere">{value || "—"}</dd>
    </div>
  );
}

/** An error that stays on screen until its cause is gone, unlike a toast. */
export function ErrorNote({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="flex gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
      <CircleAlertIcon aria-hidden className="mt-0.5 size-4 shrink-0" />
      <span>{children}</span>
    </p>
  );
}

export function SuccessNote({ children }: { children: ReactNode }) {
  return (
    <p className="flex gap-2 rounded-lg border border-success/30 bg-success/5 p-3 text-sm text-success">
      <CircleCheckIcon aria-hidden className="mt-0.5 size-4 shrink-0" />
      <span>{children}</span>
    </p>
  );
}
