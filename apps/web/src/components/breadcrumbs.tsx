"use client";

import { ChevronRightIcon } from "lucide-react";
import Link from "next/link";
import { useT } from "@/hooks/use-t";

export function Breadcrumbs({ crumbs }: { crumbs: { label: string; href?: string }[] }) {
  const t = useT();
  return (
    <nav aria-label={t("nav.breadcrumb")}>
      <ol className="flex flex-wrap items-center gap-1 text-sm text-muted-foreground">
        {crumbs.map(({ label, href }, i) => (
          <li key={label} className="flex items-center gap-1">
            {i > 0 && <ChevronRightIcon aria-hidden className="size-3.5" />}
            {href ? (
              <Link href={href} className="py-1 hover:text-foreground hover:underline">
                {label}
              </Link>
            ) : (
              label
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
