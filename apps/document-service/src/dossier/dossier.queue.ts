import { Injectable, type OnModuleDestroy, ServiceUnavailableException } from "@nestjs/common";
import { Queue } from "bullmq";

export const redis = () => ({ url: process.env.REDIS_URL ?? "redis://localhost:6379" });
export const LANDING_QUEUE = "uploads";
export const READING_QUEUE = "reading";
/** How often a job runs before it counts as failed. Later runs wait 5 s, then 10 s. */
const RETRY = { attempts: 3, backoff: { type: "exponential", delay: 5_000 } } as const;

export type ReadingJob = { documentId: string; actorId: string };

/** Puts dossier files in line for the background work in dossier.worker.ts. Only ids travel through Redis. */
@Injectable()
export class DossierQueue implements OnModuleDestroy {
  private queues = new Map<string, Queue>();

  /** Waits for an uploaded file to show up in storage. */
  land(uploadId: string) {
    return this.add(LANDING_QUEUE, uploadId, { uploadId }, 2_000);
  }

  /** Has AI read a document that is in storage. */
  read(job: ReadingJob) {
    return this.add(READING_QUEUE, job.documentId, job);
  }

  // The id is the job's id and finished jobs are dropped: adding one that is still waiting or running does nothing.
  private async add(name: string, jobId: string, data: object, delay = 0) {
    try {
      await this.queue(name).add(name, data, { ...RETRY, jobId, delay, removeOnComplete: true, removeOnFail: true });
    } catch {
      throw new ServiceUnavailableException("Không kết nối được hàng đợi (Redis).");
    }
  }

  /** On first use, so the service starts and its other routes work without Redis. */
  private queue(name: string) {
    let queue = this.queues.get(name);
    if (!queue) {
      // Fail within seconds when Redis is down instead of queueing commands forever.
      queue = new Queue(name, { connection: { ...redis(), maxRetriesPerRequest: 3 } });
      queue.on("error", (e) => console.error(`${name} queue: ${e.message}`));
      this.queues.set(name, queue);
    }
    return queue;
  }

  async onModuleDestroy() {
    await Promise.all([...this.queues.values()].map((q) => q.close()));
  }
}
