import "server-only";
import { cookies } from "next/headers";

const COOKIE = "ch_token";

export async function getToken() {
  return (await cookies()).get(COOKIE)?.value;
}

export async function setToken(token: string) {
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 12 * 60 * 60, // matches the API token lifetime
  });
}

export async function clearToken() {
  (await cookies()).delete(COOKIE);
}
