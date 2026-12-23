import { DeleteObjectCommand, GetObjectCommand, HeadObjectCommand, PutObjectCommand, S3Client, S3ServiceException } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { ServiceUnavailableException } from "@nestjs/common";
import { createHash } from "node:crypto";
import { createReadStream } from "node:fs";
import { access, mkdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";

// Cloudflare R2 (S3 API) when S3_BUCKET is set; otherwise local disk, used by tests and dev without R2 credentials.
const bucket = () => process.env.S3_BUCKET;
let client: S3Client | undefined;
const s3 = () =>
  (client ??= new S3Client({
    region: "auto",
    endpoint: process.env.S3_ENDPOINT,
    credentials: { accessKeyId: process.env.S3_ACCESS_KEY ?? "", secretAccessKey: process.env.S3_SECRET_KEY ?? "" },
    requestChecksumCalculation: "WHEN_REQUIRED",
    responseChecksumValidation: "WHEN_REQUIRED",
  }));
// A relative dir means the same folder in every process: under apps/document-service, which owns the files.
const root = () => path.resolve(__dirname, "../../../../apps/document-service", process.env.FILE_STORAGE_DIR ?? "storage");

/** Content-addressed and write-once: the same bytes always map to the same file, which is never overwritten. */
export async function saveFile(data: Buffer): Promise<string> {
  const sha256 = createHash("sha256").update(data).digest("hex");
  const key = fileKey(sha256);
  if (bucket()) {
    try {
      await s3().send(new PutObjectCommand({ Bucket: bucket(), Key: key, Body: data, IfNoneMatch: "*" }));
    } catch (err) {
      // 412: the object already exists, and by its key it holds these exact bytes.
      if (!(err instanceof S3ServiceException && err.$metadata.httpStatusCode === 412)) throw err;
    }
    return sha256;
  }
  const file = path.join(root(), key);
  try {
    await access(file);
  } catch {
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, data, { flag: "wx" });
  }
  return sha256;
}

export async function openFile(sha256: string): Promise<Readable> {
  const key = fileKey(sha256);
  if (!bucket()) return createReadStream(path.join(root(), key));
  const { Body } = await s3().send(new GetObjectCommand({ Bucket: bucket(), Key: key }));
  return Body as Readable;
}

export async function readStoredFile(sha256: string): Promise<Buffer> {
  return read(fileKey(sha256));
}

/**
 * Short-lived files: passed between document-service and the worker, or just uploaded by a browser. The caller deletes them.
 * Kept apart from the content-addressed files, so deleting one can never touch a stored document.
 * shortcut: a crash or a second upload through a live link leaves its file in tmp/; R2 needs a lifecycle rule on tmp/ (README).
 */
export async function saveTemp(name: string, data: Buffer): Promise<void> {
  const key = tempKey(name);
  if (bucket()) {
    await s3().send(new PutObjectCommand({ Bucket: bucket(), Key: key, Body: data }));
    return;
  }
  await mkdir(path.join(root(), "tmp"), { recursive: true });
  await writeFile(path.join(root(), key), data);
}

/** A link that lets a browser put exactly `size` bytes into temp file `name`. Needs R2: a local disk has no address to upload to. */
export async function uploadUrl(name: string, size: number, seconds: number): Promise<string> {
  if (!bucket()) throw new ServiceUnavailableException("Chưa cấu hình kho file R2 nên chưa tải lên được.");
  return getSignedUrl(s3(), new PutObjectCommand({ Bucket: bucket(), Key: tempKey(name), ContentLength: size }), { expiresIn: seconds });
}

/** Size of a temp file, or null while it is not there. */
export async function tempSize(name: string): Promise<number | null> {
  const key = tempKey(name);
  try {
    if (!bucket()) return (await stat(path.join(root(), key))).size;
    return (await s3().send(new HeadObjectCommand({ Bucket: bucket(), Key: key }))).ContentLength ?? 0;
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") return null;
    if (err instanceof S3ServiceException && err.$metadata.httpStatusCode === 404) return null;
    throw err;
  }
}

export const readTemp = (name: string) => read(tempKey(name));

export async function deleteTemp(name: string): Promise<void> {
  const key = tempKey(name);
  if (bucket()) await s3().send(new DeleteObjectCommand({ Bucket: bucket(), Key: key }));
  else await rm(path.join(root(), key), { force: true });
}

async function read(key: string): Promise<Buffer> {
  if (!bucket()) return readFile(path.join(root(), key));
  const { Body } = await s3().send(new GetObjectCommand({ Bucket: bucket(), Key: key }));
  return Buffer.from(await Body!.transformToByteArray());
}

function tempKey(name: string) {
  if (!/^[0-9a-f-]{36}(\.json)?$/.test(name)) throw new Error("Invalid temp file name");
  return `tmp/${name}`;
}

function fileKey(sha256: string) {
  if (!/^[0-9a-f]{64}$/.test(sha256)) throw new Error("Invalid file hash");
  return `${sha256.slice(0, 2)}/${sha256}`;
}
