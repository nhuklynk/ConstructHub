import "server-only";
import { redirect } from "next/navigation";
import { serviceUrl } from "./services";
import { getToken } from "./session";


export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

/**
 * Server-side call to the NestJS API with the user's token. The browser never
 * sees the token; authorization is enforced by the API on every request.
 */
export async function api<T>(path: string, init: RequestInit & { json?: unknown } = {}): Promise<T> {
  const res = await apiResponse(path, init);
  return res.json() as Promise<T>;
}

/** Same as api() but returns the raw response, for file downloads. */
export async function apiResponse(path: string, init: RequestInit & { json?: unknown } = {}): Promise<Response> {
  const token = await getToken();
  if (!token) redirect("/login");

  const { json, ...rest } = init;
  const res = await fetch(serviceUrl(path), {
    ...rest,
    cache: "no-store",
    headers: {
      Authorization: `Bearer ${token}`,
      ...(json === undefined ? {} : { "Content-Type": "application/json" }),
      ...rest.headers,
    },
    body: json === undefined ? rest.body : JSON.stringify(json),
  });

  if (res.status === 401) redirect("/login");
  if (!res.ok) throw new ApiError(res.status, await errorMessage(res));
  return res;
}

async function errorMessage(res: Response) {
  try {
    const body = await res.json();
    const message = Array.isArray(body.message) ? body.message.join("; ") : body.message;
    if (message) return String(message);
  } catch {
    // Not JSON.
  }
  if (res.status === 403) return "Bạn không có quyền thực hiện thao tác này.";
  if (res.status === 404) return "Không tìm thấy dữ liệu.";
  return `Lỗi máy chủ (${res.status}).`;
}
