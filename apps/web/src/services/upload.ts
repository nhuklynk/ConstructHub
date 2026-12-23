import type { FormState } from "@/components/form-dialog";
import { requestUploads } from "@/services/actions";
import { DOSSIER_FILE_TYPES, MAX_UPLOAD_BYTES, MAX_UPLOAD_FILES } from "@/constants/uploads";

/** Whether the API would take these files. Checked here first, so a contract is not created for files that are refused. */
export const uploadable = (files: File[]) =>
  files.length <= MAX_UPLOAD_FILES &&
  files.every((f) => f.size > 0 && f.size <= MAX_UPLOAD_BYTES && DOSSIER_FILE_TYPES.split(",").some((ext) => f.name.toLowerCase().endsWith(ext)));

/**
 * Runs in the browser: gets a link per file and sends the files straight to storage.
 * Nothing is reported back; the server finds the files by itself. `failed` names those that did not get through.
 */
export async function uploadFiles(projectId: string, contractId: string, itemCode: string, files: File[]): Promise<FormState & { failed: string[] }> {
  const { error, uploads = [] } = await requestUploads(projectId, contractId, itemCode, files.map((f) => ({ fileName: f.name, size: f.size })));
  if (error) return { error, failed: files.map((f) => f.name) };
  const sent = await Promise.allSettled(
    uploads.map(async ({ url }, i) => {
      // The server stops looking when the link ends, so a slower upload must not look like a success.
      const res = await fetch(url, { method: "PUT", body: files[i], signal: AbortSignal.timeout(10 * 60 * 1000) });
      if (!res.ok) throw new Error(`Storage answered ${res.status}`);
    }),
  );
  return { failed: files.filter((_, i) => sent[i]?.status !== "fulfilled").map((f) => f.name) };
}
