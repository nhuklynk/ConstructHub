import { randomUUID } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { serviceUrl } from "@/config/services";

/** Starts Google sign-in. The state cookie ties the callback to this browser. */
export async function GET() {
  const state = randomUUID();
  const res = await fetch(serviceUrl(`/auth/google?state=${state}`), { cache: "no-store" }).catch(() => null);
  if (!res?.ok) redirect(`/login?error=${res?.status === 503 ? "google-off" : "google"}`);

  const { url } = (await res.json()) as { url: string };
  (await cookies()).set("ch_google_state", state, {
    httpOnly: true,
    sameSite: "lax", // sent on the redirect back from Google
    secure: process.env.NODE_ENV === "production",
    path: "/login/google",
    maxAge: 10 * 60,
  });
  redirect(url);
}
