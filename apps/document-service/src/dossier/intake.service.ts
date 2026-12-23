import { type DocumentType, loadTemplate, validateMetadata } from "@constructhub/checklist";
import {
  AuditService, type AuthUser, deleteTemp, Prisma, PrismaService, ProcessingStatus, readStoredFile, readTemp, saveFile, tempSize, type Tx, uploadUrl,
} from "@constructhub/service-kit";
import { BadRequestException, HttpException, Injectable, NotFoundException } from "@nestjs/common";
import { randomUUID } from "node:crypto";
import path from "node:path";
import { documentType, TEMPLATE, UPLOAD_TYPES, type UploadFileDto } from "./dossier.model";
import { DossierQueue, type ReadingJob } from "./dossier.queue";
import { Extractor } from "./extractor";
import { DocumentParser } from "./parser";

const MAX_FILE_BYTES = 50 * 1024 * 1024;
const MAX_FILES = 20;
const LINK_SECONDS = 600;

/** How a file gets into the dossier: upload link, storage, AI reading, checks. Everything after the link runs in the background. */
@Injectable()
export class IntakeService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly queue: DossierQueue,
    private readonly parser: DocumentParser,
    private readonly extractor: Extractor,
  ) {}

  /** Gives the browser one upload link per file. The files become documents once they are in storage. */
  async requestUploads(actor: AuthUser, projectId: string, contractId: string, itemCode: string, files: UploadFileDto[]) {
    await this.prisma.contract.findFirstOrThrow({ where: { id: contractId, projectId } });
    if (!loadTemplate(TEMPLATE).items.some((i) => i.code === itemCode)) throw new NotFoundException("Không có mục hồ sơ này.");
    if (files.length === 0) throw new BadRequestException("Chưa chọn file.");
    if (files.length > MAX_FILES || files.some((f) => f.size > MAX_FILE_BYTES || !uploadType(f.fileName))) {
      throw new BadRequestException("Chỉ nhận PDF, ảnh, Word, Excel, DWG; tối đa 50 MB mỗi file, 20 file mỗi lần.");
    }

    const expiresAt = new Date(Date.now() + LINK_SECONDS * 1000);
    const uploads = await Promise.all(
      files.map(async (f) => {
        const id = randomUUID();
        return { id, fileName: f.fileName, size: f.size, url: await uploadUrl(id, f.size, LINK_SECONDS) };
      }),
    );
    await this.prisma.uploadRequest.createMany({
      data: uploads.map(({ url: _, ...u }) => ({ ...u, contractId, itemCode, requestedBy: actor.id, expiresAt })),
    });
    try {
      await Promise.all(uploads.map((u) => this.queue.land(u.id)));
    } catch (error) {
      await this.prisma.uploadRequest.updateMany({ where: { id: { in: uploads.map((u) => u.id) } }, data: { status: "FAILED" } });
      throw error;
    }
    return uploads.map(({ id, url }) => ({ id, url }));
  }

  /** Files an uploaded file under its checklist item. False while the file has not arrived and still may. */
  async land(uploadId: string): Promise<boolean> {
    const upload = await this.prisma.uploadRequest.findUnique({ where: { id: uploadId }, include: { contract: true } });
    if (!upload || upload.status === "FAILED") return true;

    if (upload.status === "ACCEPTED") {
      const size = await tempSize(uploadId);
      if (size === null) {
        // Past the link's end by one more look, so a file that arrived at the last second is still found.
        if (Date.now() < upload.expiresAt.getTime() + 30_000) return false;
        await this.failUpload(uploadId);
        return true;
      }
      if (size !== upload.size) {
        await this.failUpload(uploadId);
        await deleteTemp(uploadId);
        return true;
      }
      // Copied to its content address: the upload link could still overwrite the temp file.
      const data = await readTemp(uploadId);
      const sha256 = await saveFile(data);
      await this.prisma.$transaction(async (tx) => {
        const claimed = await tx.uploadRequest.updateMany({ where: { id: uploadId, status: "ACCEPTED" }, data: { status: "COMPLETED" } });
        if (claimed.count === 0) return;
        const { contractId, itemCode, fileName } = upload;
        const doc = await tx.document.create({
          data: {
            id: uploadId, contractId, itemCode, fileName, sha256,
            mimeType: uploadType(fileName)!.mimeType,
            size: data.length,
            uploadedBy: upload.requestedBy,
            processing: uploadType(fileName)!.readable && documentType(itemCode) ? "NOT_STARTED" : "SKIPPED",
          },
        });
        await this.audit.record(tx, {
          actorId: upload.requestedBy, projectId: upload.contract.projectId, action: "CREATE", entity: "Document", entityId: doc.id, after: doc,
        });
      });
    }
    // Also reached when an earlier run stopped right after filing the document.
    const waiting = await this.prisma.document.count({ where: { id: uploadId, processing: "NOT_STARTED" } });
    if (waiting) await this.queue.read({ documentId: uploadId, actorId: upload.requestedBy });
    await deleteTemp(uploadId);
    return true;
  }

  async failUpload(uploadId: string) {
    await this.prisma.uploadRequest.updateMany({ where: { id: uploadId, status: "ACCEPTED" }, data: { status: "FAILED" } });
  }

  /** Puts a document back in line for AI, after a failure or on request. */
  async reread(actor: AuthUser, projectId: string, contractId: string, documentId: string) {
    const doc = await this.prisma.document.findFirstOrThrow({ where: { id: documentId, contractId, contract: { projectId }, removedAt: null } });
    if (!documentType(doc.itemCode)) throw new BadRequestException("Mục hồ sơ này chưa có danh sách thông tin cần đọc.");
    if (!uploadType(doc.fileName)?.readable) throw new BadRequestException("Chỉ đọc được PDF, ảnh, Word (.docx) và Excel (.xlsx).");
    await this.queue.read({ documentId, actorId: actor.id });
    // Not over a run that has already begun or ended.
    await this.prisma.document.updateMany({ where: { id: documentId, processing: doc.processing }, data: { processing: "NOT_STARTED", processingNotes: [] } });
    return { ok: true };
  }

  /** AI drafts the document's fields, then the draft is checked. Only a person ever confirms a document. */
  async read({ documentId, actorId }: ReadingJob) {
    const doc = await this.prisma.document.findFirst({ where: { id: documentId, removedAt: null } });
    const type = doc && documentType(doc.itemCode);
    if (!doc || !type) return;
    await this.prisma.document.update({ where: { id: documentId }, data: { processing: "PROCESSING", processingNotes: [] } });

    const twin = await this.prisma.document.findFirst({
      where: {
        contractId: doc.contractId, sha256: doc.sha256, removedAt: null,
        // The first one filed is the original.
        OR: [{ uploadedAt: { lt: doc.uploadedAt } }, { uploadedAt: doc.uploadedAt, id: { lt: doc.id } }],
      },
    });
    if (twin) return this.finish(documentId, actorId, async () => ({ processing: "NEEDS_REVIEW", processingNotes: [`Trùng nội dung với file ${twin.fileName} (${twin.itemCode}).`] }));

    const parsed = await this.parser.parse(doc.fileName, doc.mimeType, await readStoredFile(doc.sha256));
    const { values, matchesType } = await this.extractor.extract(type, parsed);
    await this.finish(documentId, actorId, async (tx) => {
      const notes = matchesType
        ? validateMetadata(type, Object.fromEntries(Object.entries(values).filter(([, v]) => v !== null)))
        : [`AI thấy nội dung không phải ${type.name}.`];
      const same = await this.sameNumber(tx, doc, type, values.number);
      if (same) notes.push(`Trùng số ${values.number} với file ${same.fileName}.`);
      return { extracted: values, processing: notes.length > 0 ? "NEEDS_REVIEW" : "PASSED", processingNotes: notes };
    });
  }

  /** The reading gave up. Only messages written for people are shown. */
  failReading({ documentId, actorId }: ReadingJob, error: Error) {
    const note = error instanceof HttpException ? error.message : "Xử lý tài liệu bị lỗi. Hãy thử lại.";
    return this.finish(documentId, actorId, async () => ({ processing: ProcessingStatus.FAILED, processingNotes: [note] }));
  }

  /** Stores how the reading ended, unless the document was taken out of the dossier meanwhile. */
  private finish(documentId: string, actorId: string, outcome: (tx: Tx) => Promise<Prisma.DocumentUpdateInput>) {
    return this.prisma.$transaction(async (tx) => {
      const before = await tx.document.findFirst({ where: { id: documentId, removedAt: null }, include: { contract: true } });
      if (!before) return;
      const { contract, ...document } = before;
      // Two files with the same number may finish together: one at a time per contract, so the second sees the first.
      await tx.$queryRaw`SELECT 1 FROM contracts WHERE id = ${contract.id}::uuid FOR UPDATE`;
      const after = await tx.document.update({ where: { id: documentId }, data: await outcome(tx) });
      await this.audit.record(tx, { actorId, projectId: contract.projectId, action: "UPDATE", entity: "Document", entityId: documentId, before: document, after });
    });
  }

  private async sameNumber(tx: Tx, doc: { id: string; contractId: string }, type: DocumentType, number?: string | null) {
    if (!number) return undefined;
    const itemCodes = loadTemplate(TEMPLATE).items.map((i) => i.code).filter((code) => documentType(code)?.code === type.code);
    const others = await tx.document.findMany({ where: { contractId: doc.contractId, itemCode: { in: itemCodes }, removedAt: null, id: { not: doc.id } } });
    return others.find((o) => {
      const values = (o.metadata ?? o.extracted) as Record<string, string | null> | null;
      return !!values?.number && plain(values.number) === plain(number);
    });
  }
}

const plain = (number: string) => number.replace(/\s+/g, "").toUpperCase();
const uploadType = (fileName: string) => UPLOAD_TYPES.get(path.extname(fileName).toLowerCase());
