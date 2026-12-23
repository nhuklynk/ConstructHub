"use server";

import { redirect } from "next/navigation";
import { serviceUrl } from "@/config/services";
import { clearToken, setToken } from "@/services/session";
import { getT } from "@/lib/i18n/server";


type LoginState = { error?: string; email?: string };

export async function login(_prev: LoginState, form: FormData): Promise<LoginState> {
  const t = await getT();
  const email = String(form.get("email") ?? "");
  let res: Response;
  try {
    res = await fetch(serviceUrl("/auth/login"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password: form.get("password") }),
      cache: "no-store",
    });
  } catch {
    return { error: t("login.apiUnreachable"), email };
  }
  if (res.status === 401 || res.status === 400) return { error: t("login.wrongCredentials"), email };
  if (res.status === 429) return { error: t("api.tooManyAttempts"), email };
  if (!res.ok) return { error: t("error.server", { status: res.status }), email };

  const { accessToken } = (await res.json()) as { accessToken: string };
  await setToken(accessToken);
  redirect("/dashboard");
}

export async function logout() {
  await clearToken();
  redirect("/login");
}
