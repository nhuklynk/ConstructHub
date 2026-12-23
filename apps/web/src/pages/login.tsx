import { Brand } from "@/components/brand";
import { BridgeScene } from "@/components/login/bridge-scene";
import { LoginForm } from "@/components/login/login-form";
import { cookies } from "next/headers";
import { Preferences } from "@/components/preferences";
import type { MessageKey } from "@/lib/i18n";
import { getT } from "@/lib/i18n/server";

const errors: Record<string, MessageKey> = {
  google: "login.googleFailed",
  "google-off": "login.googleNotConfigured",
  "google-pending": "login.accountPending",
  "google-account": "login.accountLocked",
};

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const t = await getT();
  const { error } = await searchParams;

  return (
    <main className="flex flex-1 flex-col lg:flex-row">
      <div className="flex flex-col justify-between gap-6 overflow-hidden bg-sidebar p-6 text-sidebar-accent-foreground lg:w-2/5 lg:p-10">
        <Brand />
        <div className="-mx-10 hidden lg:block">
          <BridgeScene />
        </div>
        <p className="hidden max-w-sm text-2xl font-semibold text-balance lg:block">{t("app.description")}</p>
      </div>
      <div className="relative flex flex-1 items-start justify-center p-6 pt-20 lg:items-center lg:pt-6">
        <Preferences theme={(await cookies()).get("theme")?.value === "dark" ? "dark" : "light"} className="absolute top-3 right-3 lg:top-6 lg:right-6" />
        <LoginForm googleError={typeof error === "string" && Object.hasOwn(errors, error) ? t(errors[error]!) : undefined} />
      </div>
    </main>
  );
}
