"use client";

import { useContext, useMemo } from "react";
import { LocaleContext } from "@/contexts/locale-context";
import { translator } from "@/lib/i18n";

/** Translator for client components; server components use getT(). */
export function useT() {
  const locale = useContext(LocaleContext);
  return useMemo(() => translator(locale), [locale]);
}
