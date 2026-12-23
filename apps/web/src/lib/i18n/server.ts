import "server-only";
import { cookies } from "next/headers";
import { toLocale, translator } from "./index";

/** Translator for server components and actions; client components use useT(). */
export async function getT() {
  return translator(toLocale((await cookies()).get("locale")?.value));
}
