import { documentTypesV1, loadTemplate, validateMetadata } from "@constructhub/checklist";
import {
  BadRequestException,
  Controller,
  Delete,
  Get,
  Body,
  Put,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  Res,
  StreamableFile,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from "@nestjs/common";
import { FilesInterceptor } from "@nestjs/platform-express";
import archiver from "archiver";
import type { Response } from "express";
import { AuditService, type AuthUser, CurrentUser, PrismaService, ProjectAccessGuard, ProjectRoles } from "@constructhub/service-kit";
import { IsObject } from "class-validator";
import { Extractor } from "./extractor";
import { openFile, readStoredFile, saveFile } from "./file-store";

// shortcut: one template for every contract; pick per project type once bridge/culvert templates exist.
const TEMPLATE = "road-new-construction.v2";
const MAX_FILE_BYTES = 50 * 1024 * 1024;
// Only these may render in the browser; an uploaded HTML/SVG shown inline would run script on the app's origin.
const PREVIEWABLE = new Set(["application/pdf", "image/png", "image/jpeg", "image/gif", "image/webp"]);

const documentFields = {
  id: true, itemCode: true, fileName: true, mimeType: true, size: true, uploadedAt: true,
  status: true, extracted: true, metadata: true, confirmedAt: true,
} as const;

/** The schema of the documents a checklist item asks for (its first evidence type). */
function documentType(itemCode: string) {
  const code = loadTemplate(TEMPLATE).items.find((i) => i.code === itemCode)?.evidenceTypes[0];
  return documentTypesV1.types.find((t) => t.code === code);
}

class ConfirmDto {
  @IsObject()
  values!: Record<string, unknown>;
}

/** The settlement dossier of a contract: its checklist items and the files filed under each. */
@Controller("projects/:projectId/contracts/:contractId")
@UseGuards(ProjectAccessGuard)
export class DossierController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly extractor: Extractor,
  ) {}

  @Get("dossier")
  async dossier(@Param("projectId", ParseUUIDPipe) projectId: string, @Param("contractId", ParseUUIDPipe) contractId: string) {
    await this.contract(projectId, contractId);
    const template = loadTemplate(TEMPLATE);
    const documents = await this.prisma.document.findMany({
      where: { contractId, removedAt: null },
      select: documentFields,
      orderBy: { uploadedAt: "asc" },
    });
    return {
      template: { code: template.code, version: template.version },
      items: template.items.map((item) => ({
        ...item,
        fields: documentType(item.code)?.fields ?? [],
        documents: documents.filter((d) => d.itemCode === item.code),
      })),
    };
  }

  /** Spec section 4: everyone but Viewers may upload. */
  @Post("dossier/:itemCode/documents")
  @ProjectRoles("MANAGER", "DOCUMENT_CONTROLLER", "ENGINEER", "ACCOUNTANT")
  @UseInterceptors(FilesInterceptor("files", 20, { limits: { fileSize: MAX_FILE_BYTES } }))
  async upload(
    @CurrentUser() actor: AuthUser,
    @Param("projectId", ParseUUIDPipe) projectId: string,
    @Param("contractId", ParseUUIDPipe) contractId: string,
    @Param("itemCode") itemCode: string,
    @UploadedFiles() files: Express.Multer.File[] = [],
  ) {
    await this.contract(projectId, contractId);
    if (!loadTemplate(TEMPLATE).items.some((i) => i.code === itemCode)) throw new NotFoundException("Không có mục hồ sơ này.");
    if (files.length === 0) throw new BadRequestException("Chưa chọn file.");

    const stored = await Promise.all(files.map(async (f) => ({ file: f, sha256: await saveFile(f.buffer) })));
    return this.prisma.$transaction(async (tx) => {
      const created = [];
      for (const { file, sha256 } of stored) {
        const doc = await tx.document.create({
          data: {
            contractId,
            itemCode,
            // Multer reads multipart file names as latin1; browsers send UTF-8 (Vietnamese names).
            fileName: Buffer.from(file.originalname, "latin1").toString("utf8"),
            mimeType: file.mimetype,
            size: file.size,
            sha256,
            uploadedBy: actor.id,
          },
        });
        await this.audit.record(tx, { actorId: actor.id, projectId, action: "CREATE", entity: "Document", entityId: doc.id, after: doc });
        created.push(doc);
      }
      return created;
    });
  }

  @Get("documents/:documentId/file")
  async file(
    @Param("projectId", ParseUUIDPipe) projectId: string,
    @Param("contractId", ParseUUIDPipe) contractId: string,
    @Param("documentId", ParseUUIDPipe) documentId: string,
    @Query("inline") inline?: string,
  ) {
    const doc = await this.prisma.document.findFirstOrThrow({ where: { id: documentId, contractId, contract: { projectId } } });
    const mode = inline === "1" && PREVIEWABLE.has(doc.mimeType) ? "inline" : "attachment";
    return new StreamableFile(await openFile(doc.sha256), {
      type: doc.mimeType,
      disposition: `${mode}; filename*=UTF-8''${encodeURIComponent(doc.fileName)}`,
    });
  }

  /** Lets AI draft the document's fields. The draft is only a suggestion until a person confirms it. */
  @Post("documents/:documentId/extract")
  @ProjectRoles("MANAGER", "DOCUMENT_CONTROLLER", "ENGINEER", "ACCOUNTANT")
  async extract(
    @CurrentUser() actor: AuthUser,
    @Param("projectId", ParseUUIDPipe) projectId: string,
    @Param("contractId", ParseUUIDPipe) contractId: string,
    @Param("documentId", ParseUUIDPipe) documentId: string,
  ) {
    const doc = await this.prisma.document.findFirstOrThrow({ where: { id: documentId, contractId, contract: { projectId }, removedAt: null } });
    const type = documentType(doc.itemCode);
    if (!type) throw new BadRequestException("Mục hồ sơ này chưa có danh sách thông tin cần đọc.");
    // Slow call (seconds): kept outside the transaction.
    const extracted = await this.extractor.extract(type, await readStoredFile(doc.sha256), doc.mimeType);
    return this.prisma.$transaction(async (tx) => {
      const after = await tx.document.update({ where: { id: documentId }, data: { extracted } });
      await this.audit.record(tx, { actorId: actor.id, projectId, action: "UPDATE", entity: "Document", entityId: documentId, before: doc, after });
      return { extracted };
    });
  }

  /** A person checks the values (AI draft or typed) and confirms them; only then is the document CONFIRMED. */
  @Put("documents/:documentId/metadata")
  @ProjectRoles("MANAGER", "DOCUMENT_CONTROLLER")
  async confirm(
    @CurrentUser() actor: AuthUser,
    @Param("projectId", ParseUUIDPipe) projectId: string,
    @Param("contractId", ParseUUIDPipe) contractId: string,
    @Param("documentId", ParseUUIDPipe) documentId: string,
    @Body() body: ConfirmDto,
  ) {
    return this.prisma.$transaction(async (tx) => {
      const before = await tx.document.findFirstOrThrow({ where: { id: documentId, contractId, contract: { projectId }, removedAt: null } });
      const type = documentType(before.itemCode);
      if (!type) throw new BadRequestException("Mục hồ sơ này chưa có danh sách thông tin cần nhập.");
      // Empty optional fields are dropped so the stored record holds only what the document says.
      const values = Object.fromEntries(Object.entries(body.values).filter(([, v]) => v !== "" && v !== null));
      const errors = validateMetadata(type, values);
      if (errors.length > 0) throw new BadRequestException(errors.join("; "));
      const after = await tx.document.update({
        where: { id: documentId },
        data: { metadata: values as Record<string, string>, status: "CONFIRMED", confirmedBy: actor.id, confirmedAt: new Date() },
      });
      await this.audit.record(tx, { actorId: actor.id, projectId, action: "UPDATE", entity: "Document", entityId: documentId, before, after });
      return { status: after.status, metadata: after.metadata };
    });
  }

  /** Takes a file out of the dossier. The record and the file stay (business data is never hard-deleted). */
  @Delete("documents/:documentId")
  @ProjectRoles("MANAGER", "DOCUMENT_CONTROLLER")
  async remove(
    @CurrentUser() actor: AuthUser,
    @Param("projectId", ParseUUIDPipe) projectId: string,
    @Param("contractId", ParseUUIDPipe) contractId: string,
    @Param("documentId", ParseUUIDPipe) documentId: string,
  ) {
    return this.prisma.$transaction(async (tx) => {
      const before = await tx.document.findFirstOrThrow({ where: { id: documentId, contractId, contract: { projectId }, removedAt: null } });
      const after = await tx.document.update({ where: { id: documentId }, data: { removedAt: new Date(), removedBy: actor.id } });
      await this.audit.record(tx, { actorId: actor.id, projectId, action: "DELETE", entity: "Document", entityId: documentId, before, after });
      return { ok: true };
    });
  }

  /** The whole dossier as a zip: one folder per checklist item, in template order. */
  @Get("dossier.zip")
  async zip(
    @Param("projectId", ParseUUIDPipe) projectId: string,
    @Param("contractId", ParseUUIDPipe) contractId: string,
    @Res() res: Response,
  ) {
    const contract = await this.contract(projectId, contractId);
    const items = loadTemplate(TEMPLATE).items;
    const documents = await this.prisma.document.findMany({ where: { contractId, removedAt: null }, orderBy: { uploadedAt: "asc" } });

    res.attachment(`Ho so quyet toan ${contract.number.replace(/[\\/:*?"<>|]/g, "-")}.zip`);
    const zip = archiver("zip");
    zip.on("error", (err) => res.destroy(err));
    zip.pipe(res);
    for (const [index, item] of items.entries()) {
      const folder = safeName(`${String(index + 1).padStart(2, "0")}. ${item.code} ${item.name}`);
      const used = new Set<string>();
      for (const doc of documents.filter((d) => d.itemCode === item.code)) {
        // One file at a time, so remote streams are not left open and idle while earlier entries are written.
        const written = new Promise((resolve) => zip.once("entry", resolve));
        zip.append(await openFile(doc.sha256), { name: `${folder}/${uniqueName(safeName(doc.fileName), used)}` });
        await written;
      }
    }
    await zip.finalize();
  }

  private contract(projectId: string, contractId: string) {
    return this.prisma.contract.findFirstOrThrow({ where: { id: contractId, projectId } });
  }
}

function safeName(name: string) {
  return name.replace(/[\\/:*?"<>|]/g, "-").slice(0, 150);
}

/** Two uploads named "BB.pdf" become "BB.pdf" and "BB (2).pdf" inside the zip. */
function uniqueName(name: string, used: Set<string>) {
  let candidate = name;
  for (let n = 2; used.has(candidate.toLowerCase()); n++) candidate = name.replace(/(\.[^.]*)?$/, ` (${n})$1`);
  used.add(candidate.toLowerCase());
  return candidate;
}
