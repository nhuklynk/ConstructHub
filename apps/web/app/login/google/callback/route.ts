import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { serviceUrl } from "@/config/services";
import { setToken } from "@/services/session";

export async function GET(req: NextRequest) {
  const jar = await cookies();
  const expected = jar.get("ch_google_state")?.value;
  jar.delete({ name: "ch_google_state", path: "/login/google" });

  const code = req.nextUrl.searchParams.get("code");
  if (!code || !expected || req.nextUrl.searchParams.get("state") !== expected) redirect("/login?error=google");

  const res = await fetch(serviceUrl("/auth/google"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ code }),
    cache: "no-store",
  }).catch(() => null);
  if (res?.status === 403 && (await res.json()).pending) redirect("/login?error=google-pending");
  if (!res?.ok) redirect(`/login?error=${res?.status === 403 ? "google-account" : "google"}`);

  const { accessToken } = (await res.json()) as { accessToken: string };
  await setToken(accessToken);
  redirect("/dashboard");
}
