import { deleteTemp, readTemp, saveTemp } from "@constructhub/service-kit";
import {
  BadRequestException,
  GatewayTimeoutException,
  Injectable,
  type OnModuleDestroy,
  ServiceUnavailableException,
  UnprocessableEntityException,
} from "@nestjs/common";
import { Queue, QueueEvents } from "bullmq";
import { randomUUID } from "node:crypto";
import path from "node:path";
import { IMAGE_TYPES } from "@constructhub/llm";

const TIMEOUT_MS = 120_000;
// About 200k tokens; past this the AI call fails or gets very expensive.
const MAX_CHARS = 400_000;

/** What AI gets to read: the parsed text, or the file itself when only looking at it works (scan, photo). */
export type ParsedDocument = { text: string; file?: undefined } | { file: { data: Buffer; mimeType: string }; text?: undefined };

/** Hands files to the parser in apps/worker over the "documents" queue. */
@Injectable()
export class DocumentParser implements OnModuleDestroy {
  private connected?: { queue: Queue; events: QueueEvents };

  async parse(fileName: string, mimeType: string, data: Buffer): Promise<ParsedDocument> {
    if ((IMAGE_TYPES as readonly string[]).includes(mimeType)) return { file: { data, mimeType } };
    // Office files go by name: browsers send no MIME type for them on a machine without Office.
    const ext = mimeType === "application/pdf" ? ".pdf" : path.extname(fileName).toLowerCase();
    if (ext === ".doc" || ext === ".xls") throw new BadRequestException(`Định dạng ${ext} cũ chưa đọc được. Lưu lại thành ${ext}x rồi tải lên.`);
    if (![".docx", ".xlsx", ".pdf"].includes(ext)) throw new BadRequestException("Chỉ đọc được PDF, ảnh, Word (.docx) và Excel (.xlsx).");

    const { text } = await this.run("parse", ext, data);
    if (text === null) return { file: { data, mimeType: "application/pdf" } };
    if (text.length > MAX_CHARS) throw new BadRequestException("Nội dung file quá dài để AI đọc. Tách nhỏ file rồi tải lại.");
    return { text };
  }

  /** An AutoCAD file as text with positions, plus a picture when the format allows one. */
  async parseDrawing(data: Buffer): Promise<{ text: string; file?: { data: Buffer; mimeType: string } }> {
    const { text, image } = await this.run("drawing", "", data);
    if (!text) throw new UnprocessableEntityException("Không đọc được bản vẽ.");
    if (text.length > MAX_CHARS) throw new BadRequestException("Bản vẽ có quá nhiều chữ để AI đọc. Tách nhỏ file rồi tải lại.");
    return { text, file: image ? { data: Buffer.from(image, "base64"), mimeType: "image/png" } : undefined };
  }

  private async run(jobName: "parse" | "drawing", ext: string, data: Buffer): Promise<{ text: string | null; image?: string }> {
    const { queue, events } = this.connect();
    const workers = await queue.getWorkersCount().catch(() => {
      throw new ServiceUnavailableException("Không kết nối được hàng đợi (Redis).");
    });
    if (workers === 0) throw new ServiceUnavailableException("Bộ đọc tài liệu (worker) chưa chạy.");

    const id = randomUUID();
    try {
      await saveTemp(id, data);
      // Finished jobs stay a while: waitUntilFinished must still find one that ends before it starts waiting.
      const job = await queue.add(jobName, { id, ext }, { removeOnComplete: 100, removeOnFail: 100 });
      try {
        await job.waitUntilFinished(events, TIMEOUT_MS);
      } catch (error) {
        if (await job.isFailed()) throw new UnprocessableEntityException((error as Error).message);
        await job.remove().catch(() => undefined); // already running: it fails once its file is gone
        throw new GatewayTimeoutException("Đọc file quá lâu. Thử lại hoặc tách nhỏ file.");
      }
      return JSON.parse((await readTemp(`${id}.json`)).toString("utf8")) as { text: string | null; image?: string };
    } finally {
      await Promise.all([deleteTemp(id), deleteTemp(`${id}.json`)]);
    }
  }

  /** On first use, so the service starts and its other routes work without Redis. */
  private connect() {
    if (!this.connected) {
      const connection = { url: process.env.REDIS_URL ?? "redis://localhost:6379" };
      // Fail within seconds when Redis is down instead of queueing commands forever.
      const queue = new Queue("documents", { connection: { ...connection, maxRetriesPerRequest: 3 } });
      const events = new QueueEvents("documents", { connection });
      const log = (e: Error) => console.error(`documents queue: ${e.message}`);
      queue.on("error", log);
      events.on("error", log);
      this.connected = { queue, events };
    }
    return this.connected;
  }

  async onModuleDestroy() {
    await Promise.all([this.connected?.queue.close(), this.connected?.events.close()]);
  }
}
