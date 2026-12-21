import { GetObjectCommand, PutObjectCommand, S3Client, S3ServiceException } from "@aws-sdk/client-s3";
import { createHash } from "node:crypto";
import { createReadStream } from "node:fs";
import { access, mkdir, readFile, writeFile } from "node:fs/promises";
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
const root = () => path.resolve(process.env.FILE_STORAGE_DIR ?? "storage");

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
  const key = fileKey(sha256);
  if (!bucket()) return readFile(path.join(root(), key));
  const { Body } = await s3().send(new GetObjectCommand({ Bucket: bucket(), Key: key }));
  return Buffer.from(await Body!.transformToByteArray());
}

function fileKey(sha256: string) {
  if (!/^[0-9a-f]{64}$/.test(sha256)) throw new Error("Invalid file hash");
  return `${sha256.slice(0, 2)}/${sha256}`;
}
