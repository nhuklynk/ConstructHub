import { cookies } from "next/headers";
import { AccountMenu } from "@/components/account-menu";
import { AppNav } from "@/components/app-nav";
import { Sidebar } from "@/components/sidebar";
import { api } from "@/services/api";
import type { User } from "@/types";
import { getT } from "@/lib/i18n/server";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const t = await getT();
  const me = await api<User>("/auth/me");
  const jar = await cookies();

  return (
    <div className="flex flex-1 flex-col lg:flex-row">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-card focus:px-4 focus:py-2 focus:shadow-lg"
      >
        {t("nav.skipToContent")}
      </a>
      <Sidebar defaultCollapsed={jar.get("sidebar")?.value === "collapsed"}>
        <AppNav isAdmin={me.isAdmin} defaultClosed={jar.get("nav-closed")?.value.split(".") ?? []} />
        <AccountMenu user={me} theme={jar.get("theme")?.value === "dark" ? "dark" : "light"} />
      </Sidebar>
      <main id="main" tabIndex={-1} className="min-w-0 flex-1 p-4 outline-none md:p-6 lg:p-8">
        <div className="mx-auto w-full max-w-7xl">{children}</div>
      </main>
    </div>
  );
}
