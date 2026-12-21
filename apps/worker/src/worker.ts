/**
 * Background worker: OCR, classification, extraction, validation runs and
 * exports (MVP spec, section 12.2). Jobs arrive on the "documents" queue.
 * No processors exist yet; unknown job names fail loudly instead of passing.
 */
import { Worker } from "bullmq";

try {
  process.loadEnvFile(new URL("../../../.env", import.meta.url));
} catch {
  // No .env file: rely on the real environment.
}

const redisUrl = new URL(process.env.REDIS_URL ?? "redis://localhost:6379");
const connection = { host: redisUrl.hostname, port: Number(redisUrl.port || 6379) };

const worker = new Worker(
  "documents",
  async (job) => {
    throw new Error(`No processor for job "${job.name}" yet`);
  },
  { connection },
);

worker.on("ready", () => console.log("worker: listening on queue 'documents'"));
worker.on("failed", (job, err) => console.error(`worker: job ${job?.id} failed: ${err.message}`));

const shutdown = async () => {
  await worker.close();
  process.exit(0);
};
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
