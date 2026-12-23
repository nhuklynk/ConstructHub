"use client";

import { PanelLeftCloseIcon, PanelLeftOpenIcon } from "lucide-react";
import Link from "next/link";
import { type ReactNode, useState } from "react";
import { Brand } from "@/components/brand";
import { Button } from "@/components/ui/button";
import { useT } from "@/hooks/use-t";

/** A bar on top of small screens; from lg up a sidebar that folds to icons. The choice is kept in a cookie so the server renders it right. */
export function Sidebar({ defaultCollapsed, children }: { defaultCollapsed: boolean; children: ReactNode }) {
  const t = useT();
  const [collapsed, setCollapsed] = useState(defaultCollapsed);
  const label = collapsed ? t("nav.expandMenu") : t("nav.collapseMenu");

  function toggle() {
    document.cookie = `sidebar=${collapsed ? "open" : "collapsed"}; path=/; max-age=31536000; samesite=lax`;
    setCollapsed(!collapsed);
  }

  return (
    <div
      data-collapsed={collapsed || undefined}
      className="group/sidebar flex shrink-0 flex-wrap items-center gap-x-4 gap-y-3 bg-sidebar p-3 text-sidebar-foreground transition-[width] lg:sticky lg:top-0 lg:h-dvh lg:w-64 lg:flex-col lg:flex-nowrap lg:items-stretch lg:gap-6 lg:overflow-x-hidden lg:p-4 lg:data-collapsed:w-19"
    >
      <div className="order-1 flex items-center justify-between gap-2 lg:group-data-collapsed/sidebar:flex-col">
        <Link
          href="/dashboard"
          className="rounded-lg text-sidebar-accent-foreground outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring"
        >
          <Brand />
        </Link>
        <Button
          variant="ghost"
          size="icon"
          aria-label={label}
          title={label}
          onClick={toggle}
          className="hidden hover:bg-sidebar-accent hover:text-sidebar-accent-foreground lg:inline-flex"
        >
          {collapsed ? <PanelLeftOpenIcon /> : <PanelLeftCloseIcon />}
        </Button>
      </div>
      {children}
    </div>
  );
}
