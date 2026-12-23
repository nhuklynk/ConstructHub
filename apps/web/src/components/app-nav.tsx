"use client";

import { ChevronDownIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { NAV_GROUPS } from "@/constants/navigation";
import { saveCookie } from "@/hooks/use-preference";
import { useT } from "@/hooks/use-t";
import { cn } from "@/lib/utils";

/**
 * Tabs under the brand on small screens; from lg up a sidebar list whose groups open and close, with lines for the group names when folded.
 * A closed group still shows the current page, and the choice is kept in a cookie so the server renders it right.
 */
export function AppNav({ isAdmin, defaultClosed }: { isAdmin: boolean; defaultClosed: string[] }) {
  const t = useT();
  const path = usePathname() ?? ""; // typed as nullable because a `pages` folder exists
  const [closed, setClosed] = useState(defaultClosed);

  function toggle(id: string) {
    const next = closed.includes(id) ? closed.filter((c) => c !== id) : [...closed, id];
    saveCookie("nav-closed", next.join("."));
    setClosed(next);
  }

  return (
    <nav
      aria-label={t("nav.main")}
      className={cn(
        "order-3 grid w-full gap-1 lg:order-2 lg:flex lg:min-h-0 lg:flex-1 lg:flex-col lg:gap-5 lg:overflow-y-auto lg:group-data-collapsed/sidebar:gap-3",
        isAdmin ? "grid-cols-3 sm:grid-cols-6" : "grid-cols-4",
      )}
    >
      {NAV_GROUPS.filter((group) => isAdmin || !group.admin).map((group) => (
        <div
          key={group.id}
          role="group"
          aria-label={t(group.label)}
          className="contents border-sidebar-border lg:grid lg:gap-1 lg:group-data-collapsed/sidebar:not-first:border-t lg:group-data-collapsed/sidebar:not-first:pt-3"
        >
          <button
            type="button"
            aria-expanded={!closed.includes(group.id)}
            onClick={() => toggle(group.id)}
            className="group hidden min-h-8 items-center justify-between rounded-lg px-3 text-left text-xs font-medium text-sidebar-foreground/75 transition-colors outline-none hover:text-sidebar-accent-foreground focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:ring-inset lg:flex lg:group-data-collapsed/sidebar:hidden"
          >
            {t(group.label)}
            <ChevronDownIcon aria-hidden className="size-4 transition-transform group-aria-[expanded=false]:-rotate-90" />
          </button>
          {group.links.map(({ href, label, icon: Icon }) => {
            const current = path === href ? "page" : path.startsWith(`${href}/`) ? "true" : undefined;
            return (
              <Link
                key={href}
                href={href}
                title={t(label)}
                aria-current={current}
                className={cn(
                  "group flex min-h-11 flex-col items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-center text-xs transition-colors outline-none hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:ring-inset aria-[current]:bg-sidebar-accent aria-[current]:font-medium aria-[current]:text-sidebar-accent-foreground lg:min-h-10 lg:flex-row lg:justify-start lg:gap-3 lg:px-3 lg:text-sm lg:group-data-collapsed/sidebar:justify-center",
                  !current && closed.includes(group.id) && "lg:hidden lg:group-data-collapsed/sidebar:flex",
                )}
              >
                <Icon aria-hidden className="size-4 shrink-0 group-aria-[current]:text-sidebar-primary" />
                <span className="lg:group-data-collapsed/sidebar:sr-only">{t(label)}</span>
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}
