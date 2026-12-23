"use client";

import type { ReactNode } from "react";
import { LocaleContext } from "@/contexts/locale-context";
import type { Locale } from "@/lib/i18n";

export function LocaleProvider({ locale, children }: { locale: Locale; children: ReactNode }) {
  return <LocaleContext value={locale}>{children}</LocaleContext>;
}
