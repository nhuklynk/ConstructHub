import Link from "next/link";
import { logout } from "@/app/login/actions";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import type { User } from "@/lib/types";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const me = await api<User>("/auth/me");

  return (
    <div className="flex flex-1 flex-col">
      <header className="border-b bg-background">
        <div className="mx-auto flex h-14 max-w-7xl items-center gap-6 px-6">
          <Link href="/projects" className="font-semibold">
            ConstructHub
          </Link>
          <nav className="flex gap-4 text-sm text-muted-foreground">
            <Link href="/projects" className="hover:text-foreground">
              Dự án
            </Link>
          </nav>
          <div className="ml-auto flex items-center gap-3 text-sm">
            <span className="text-muted-foreground">
              {me.name}
              {me.isAdmin && " · Quản trị"}
            </span>
            <form action={logout}>
              <Button type="submit" variant="ghost" size="sm">
                Đăng xuất
              </Button>
            </form>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-7xl flex-1 p-6">{children}</main>
    </div>
  );
}
