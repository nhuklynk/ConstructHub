import { Logger, ServiceUnavailableException, UnauthorizedException } from "@nestjs/common";

function config() {
  const { GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REDIRECT_URI } = process.env;
  if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET) throw new ServiceUnavailableException("Chưa cấu hình đăng nhập Google.");
  return {
    client_id: GOOGLE_CLIENT_ID,
    client_secret: GOOGLE_CLIENT_SECRET,
    redirect_uri: GOOGLE_REDIRECT_URI || "http://localhost:3001/login/google/callback",
  };
}

export function googleAuthUrl(state: string) {
  const { client_id, redirect_uri } = config();
  const params = { client_id, redirect_uri, response_type: "code", scope: "openid email profile", prompt: "select_account", state };
  return `https://accounts.google.com/o/oauth2/v2/auth?${new URLSearchParams(params)}`;
}

/** Exchanges the authorization code for Google's ID token. */
export async function googleIdToken(code: string) {
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    body: new URLSearchParams({ ...config(), code, grant_type: "authorization_code" }),
    signal: AbortSignal.timeout(10_000),
  });
  const body = (await res.json()) as { id_token?: string; error?: string };
  if (!res.ok || !body.id_token) {
    new Logger("GoogleLogin").warn(`Token exchange failed: ${res.status} ${body.error}`);
    throw new UnauthorizedException("Google từ chối đăng nhập.");
  }
  return body.id_token;
}
