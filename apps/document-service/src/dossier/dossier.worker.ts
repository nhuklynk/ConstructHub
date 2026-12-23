import { HttpException, Injectable, type OnModuleDestroy } from "@nestjs/common";
import { DelayedError, Worker } from "bullmq";
import { LANDING_QUEUE, READING_QUEUE, type ReadingJob, redis } from "./dossier.queue";
import { IntakeService } from "./intake.service";

/** Runs the background jobs of dossier uploads. Started by main.ts only, so tests never take jobs from a dev Redis. */
@Injectable()
export class DossierWorker implements OnModuleDestroy {
  private workers: Worker[] = [];

  constructor(private readonly intake: IntakeService) {}

  start() {
    const landing = new Worker<{ uploadId: string }>(
      LANDING_QUEUE,
      async (job, token) => {
        if (await this.intake.land(job.data.uploadId)) return;
        // Looks again after 2, 4, 8, 16 s, then every 30 s: waiting as long as it has waited so far.
        const waited = Date.now() - job.timestamp;
        await job.moveToDelayed(Date.now() + Math.min(Math.max(waited, 2_000), 30_000), token);
        throw new DelayedError();
      },
      { connection: redis(), concurrency: 4 },
    );
    const reading = new Worker<ReadingJob>(
      READING_QUEUE,
      async (job) => {
        try {
          await this.intake.read(job.data);
        } catch (error) {
          // The file itself is the problem (too long, broken): trying again would only cost more.
          if (error instanceof HttpException && error.getStatus() < 500) job.discard();
          throw error;
        }
      },
      { connection: redis(), concurrency: 2 },
    );
    // finishedOn is set only when no attempt is left.
    landing.on("failed", (job) => {
      if (job?.finishedOn) this.intake.failUpload(job.data.uploadId).catch(log);
    });
    reading.on("failed", (job, error) => {
      if (job?.finishedOn) this.intake.failReading(job.data, error).catch(log);
    });
    this.workers = [landing, reading];
    for (const worker of this.workers) {
      worker.on("error", log);
      worker.on("failed", (job, error) => console.error(`${worker.name}: job ${job?.id} failed: ${error.message}`));
    }
  }

  async onModuleDestroy() {
    await Promise.all(this.workers.map((w) => w.close()));
  }
}

const log = (error: Error) => console.error(`dossier worker: ${error.message}`);
