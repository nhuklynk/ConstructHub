"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

export function saveCookie(name: string, value: string) {
  document.cookie = `${name}=${value}; path=/; max-age=31536000; samesite=lax`;
}

/** Language and light/dark live in cookies, so the server renders the page right from the first byte. */
export function usePreference() {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  function save(name: "locale" | "theme", value: string) {
    saveCookie(name, value);
    startTransition(() => router.refresh());
  }
  return [pending, save] as const;
}
