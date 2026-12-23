import { ApiError, apiResponse } from "@/services/api";

/**
 * Streams a dossier file or zip from the API to the browser. The token stays in
 * the httpOnly cookie; the API checks project access on every download.
 * `?inline=1` asks the API to show a PDF or image in the browser instead of downloading it.
 */
export async function GET(req: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const path = (await params).path.join("/");
  if (!/^projects\/[\w-]+\/contracts\/[\w-]+\/(documents\/[\w-]+\/file|dossier\.zip)$/.test(path)) {
    return new Response("Not found", { status: 404 });
  }
  const inline = new URL(req.url).searchParams.get("inline") === "1" ? "?inline=1" : "";
  try {
    const res = await apiResponse(`/${path}${inline}`);
    return new Response(res.body, {
      headers: {
        "Content-Type": res.headers.get("Content-Type") ?? "application/octet-stream",
        "Content-Disposition": res.headers.get("Content-Disposition") ?? "attachment",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    if (error instanceof ApiError) return new Response(error.message, { status: error.status });
    throw error;
  }
}
