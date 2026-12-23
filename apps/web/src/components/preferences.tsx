"use client";

import { MoonIcon, SunIcon } from "lucide-react";
import { LANGUAGES, type Theme } from "@/constants/preferences";
import { usePreference } from "@/hooks/use-preference";
import { cn } from "@/lib/utils";
import { useT } from "@/hooks/use-t";

const BUTTON =
  "inline-flex h-8 min-w-8 items-center justify-center rounded-md px-2 text-xs font-medium transition-colors outline-none hover:text-current focus-visible:ring-2 focus-visible:ring-ring";

/** Both switches in the open, for the login page; signed-in users have them in AccountMenu. */
export function Preferences({ theme, className }: { theme: Theme; className?: string }) {
  const t = useT();
  const [pending, save] = usePreference();
  const themeLabel = theme === "dark" ? t("preferences.switchToLight") : t("preferences.switchToDark");

  return (
    <div className={cn("flex items-center gap-1", className)} aria-busy={pending}>
      <div role="group" aria-label={t("preferences.language")} className="flex rounded-lg border border-current/20 p-0.5">
        {LANGUAGES.map(({ locale, short, name }) => (
          <button
            key={locale}
            type="button"
            lang={locale}
            title={name}
            aria-label={name}
            aria-pressed={t.locale === locale}
            onClick={() => save("locale", locale)}
            className={cn(BUTTON, "h-7 opacity-70 hover:opacity-100 aria-pressed:bg-current/15 aria-pressed:opacity-100")}
          >
            {short}
          </button>
        ))}
      </div>
      <button
        type="button"
        title={themeLabel}
        aria-label={themeLabel}
        onClick={() => save("theme", theme === "dark" ? "light" : "dark")}
        className={cn(BUTTON, "hover:bg-current/10")}
      >
        {theme === "dark" ? <SunIcon className="size-4" /> : <MoonIcon className="size-4" />}
      </button>
    </div>
  );
}
