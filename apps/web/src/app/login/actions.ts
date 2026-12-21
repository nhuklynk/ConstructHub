"use server";

import { redirect } from "next/navigation";
import { serviceUrl } from "@/lib/services";
import { clearToken, setToken } from "@/lib/session";


type LoginState = { error?: string; email?: string };

export async function login(_prev: LoginState, form: FormData): Promise<LoginState> {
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
    return { error: "Không kết nối được máy chủ API.", email };
  }
  if (res.status === 401 || res.status === 400) return { error: "Tên đăng nhập hoặc mật khẩu không đúng.", email };
  if (!res.ok) return { error: `Lỗi máy chủ (${res.status}).`, email };

  const { accessToken } = (await res.json()) as { accessToken: string };
  await setToken(accessToken);
  redirect("/projects");
}

export async function logout() {
  await clearToken();
  redirect("/login");
}
