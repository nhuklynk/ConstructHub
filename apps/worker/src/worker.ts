/**
 * Background worker. Jobs arrive on the "documents" queue; unknown job names fail loudly.
 * "parse" and "drawing" read temp file `id` and write `id.json` = { text } or { text, image }. Only the id travels through
 * Redis, never document content. document-service deletes both files (its parser.ts).
 */
import { readTemp, saveTemp } from "@constructhub/service-kit/dist/common/file-store.js";
import { Worker } from "bullmq";
import { parseDrawing } from "./drawing";
import { parseDocument } from "./parse";

try {
  process.loadEnvFile(new URL("../../../.env", import.meta.url));
} catch {
  // No .env file: rely on the real environment.
}

const connection = { url: process.env.REDIS_URL ?? "redis://localhost:6379" };

const worker = new Worker(
  "documents",
  async (job) => {
    if (job.name !== "parse" && job.name !== "drawing") throw new Error(`No processor for job "${job.name}"`);
    const { id, ext } = job.data as { id: string; ext: string };
    const data = await readTemp(id);
    const result = job.name === "drawing" ? await parseDrawing(data) : { text: await parseDocument(ext, data) };
    await saveTemp(`${id}.json`, Buffer.from(JSON.stringify(result)));
  },
  // A large DWG blocks the event loop for longer than the default 30 s lock, and would run twice.
  { connection, concurrency: 2, lockDuration: 150_000 },
);

worker.on("ready", () => console.log("worker: listening on queue 'documents'"));
worker.on("failed", (job, err) => console.error(`worker: job ${job?.id} failed: ${err.message}`));

const shutdown = async () => {
  await worker.close();
  process.exit(0);
};
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
