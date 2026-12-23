import { VALIDATION_RULES_VERSION, documentTypesV1, loadTemplate, skillFor, validateDossier, validateMetadata } from "@constructhub/checklist";
import { BadRequestException, Injectable } from "@nestjs/common";
import archiver from "archiver";
import { AuditService, type AuthUser, openFile, PrismaService, readStoredFile } from "@constructhub/service-kit";
import { once } from "node:events";
import type { Writable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { type ConfirmDto, documentFields, documentType, TEMPLATE } from "./dossier.model";
import { DocumentParser } from "./parser";
import { Reviewer } from "./reviewer";

/** The settlement dossier of a contract: its checklist items and the files filed under each. */
@Injectable()
export class DossierService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
    private readonly parser: DocumentParser,
    private readonly reviewer: Reviewer,
  ) {}

  async dossier(projectId: string, contractId: string) {
    await this.contract(projectId, contractId);
    const template = loadTemplate(TEMPLATE);
    const documents = await this.prisma.document.findMany({
      where: { contractId, removedAt: null },
      select: documentFields,
      orderBy: { uploadedAt: "asc" },
    });
    // Uploads on their way, and the ones that failed lately so the user knows to send them again.
    const uploads = await this.prisma.uploadRequest.findMany({
      where: { contractId, status: { not: "COMPLETED" }, createdAt: { gte: new Date(Date.now() - 24 * 3600 * 1000) } },
      select: { id: true, itemCode: true, fileName: true, status: true },
      orderBy: { createdAt: "asc" },
    });
    return {
      template: { code: template.code, version: template.version },
      items: template.items.map((item) => ({
        ...item,
        fields: documentType(item.code)?.fields ?? [],
        skill: skillFor(documentType(item.code)?.code) ?? null,
        documents: documents.filter((d) => d.itemCode === item.code),
        uploads: uploads.filter((u) => u.itemCode === item.code),
      })),
    };
  }

  /** What is wrong with the dossier, by the rule set (handoff section 11). Cheap, no AI. */
  async validation(projectId: string, contractId: string) {
    const { template, documents } = await this.dossierData(projectId, contractId);
    return { rulesVersion: VALIDATION_RULES_VERSION, findings: validateDossier(template, documentTypesV1, documents) };
  }

  /** AI reads the whole dossier with the review knowledge and adds what the rules miss. Suggestions only. */
  async review(projectId: string, contractId: string) {
    const { template, documents } = await this.dossierData(projectId, contractId);
    const ruleFindings = validateDossier(template, documentTypesV1, documents);
    return { knowledge: skillFor(template.code), ...(await this.reviewer.review(template, documents, ruleFindings)) };
  }

  /** Also serves files already taken out of the dossier. */
  async file(projectId: string, contractId: string, documentId: string) {
    const doc = await this.prisma.document.findFirstOrThrow({ where: { id: documentId, contractId, contract: { projectId } } });
    return { doc, stream: await openFile(doc.sha256) };
  }

  /** AI checks the document itself with the skill of its type. Suggestions only; the findings are not stored. */
  async reviewDocument(actor: AuthUser, projectId: string, contractId: string, documentId: string) {
    const doc = await this.prisma.document.findFirstOrThrow({ where: { id: documentId, contractId, contract: { projectId }, removedAt: null } });
    const type = documentType(doc.itemCode);
    if (!skillFor(type?.code)) throw new BadRequestException("Loại tài liệu này chưa có tiêu chí review riêng.");
    const parsed = await this.parser.parse(doc.fileName, doc.mimeType, await readStoredFile(doc.sha256));
    const review = await this.reviewer.reviewDocument(type, parsed, { itemCode: doc.itemCode, documentId });
    await this.prisma.check.create({ data: { kind: "DOCUMENT", itemCode: doc.itemCode, userId: actor.id } });
    return review;
  }

  /** A person checks the values (AI draft or typed) and confirms them; only then is the document CONFIRMED. */
  confirm(actor: AuthUser, projectId: string, contractId: string, documentId: string, body: ConfirmDto) {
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
  remove(actor: AuthUser, projectId: string, contractId: string, documentId: string) {
    return this.prisma.$transaction(async (tx) => {
      const before = await tx.document.findFirstOrThrow({ where: { id: documentId, contractId, contract: { projectId }, removedAt: null } });
      const after = await tx.document.update({ where: { id: documentId }, data: { removedAt: new Date(), removedBy: actor.id } });
      await this.audit.record(tx, { actorId: actor.id, projectId, action: "DELETE", entity: "Document", entityId: documentId, before, after });
      return { ok: true };
    });
  }

  /** The whole dossier as a zip: one folder per checklist item, in template order. */
  async zipEntries(projectId: string, contractId: string) {
    const contract = await this.contract(projectId, contractId);
    const documents = await this.prisma.document.findMany({ where: { contractId, removedAt: null }, orderBy: { uploadedAt: "asc" } });
    const entries = loadTemplate(TEMPLATE).items.flatMap((item, index) => {
      const folder = safeName(`${String(index + 1).padStart(2, "0")}. ${item.code} ${item.name}`);
      const used = new Set<string>();
      return documents
        .filter((d) => d.itemCode === item.code)
        .map((doc) => ({ sha256: doc.sha256, name: `${folder}/${uniqueName(safeName(doc.fileName), used)}` }));
    });
    return { fileName: `Ho so quyet toan ${contract.number.replace(/[\\/:*?"<>|]/g, "-")}.zip`, entries };
  }

  async writeZip(entries: { sha256: string; name: string }[], out: Writable) {
    const zip = archiver("zip");
    // Rejects as soon as the client leaves or the zip fails; every wait below races against it.
    const sent = pipeline(zip, out);
    sent.catch(() => {}); // may reject while a file is being opened, when nothing awaits it yet
    try {
      for (const { sha256, name } of entries) {
        // One file at a time, so remote streams are not left open and idle while earlier entries are written.
        const file = await openFile(sha256);
        try {
          const failed = new Promise((_, reject) => file.on("error", reject));
          const written = once(zip, "entry");
          zip.append(file, { name });
          await Promise.race([written, failed, sent]);
        } finally {
          file.destroy(); // an unread file would keep its storage connection, and those run out
        }
      }
      zip.finalize().catch(() => {}); // a failure also reaches `sent`
      await sent;
    } catch (err) {
      out.destroy(); // a cut connection tells the browser the zip is incomplete
      if ((err as NodeJS.ErrnoException).code !== "ERR_STREAM_PREMATURE_CLOSE") throw err; // that one: the user cancelled
    }
  }

  private async dossierData(projectId: string, contractId: string) {
    await this.contract(projectId, contractId);
    const documents = await this.prisma.document.findMany({
      where: { contractId, removedAt: null },
      select: { id: true, itemCode: true, fileName: true, status: true, metadata: true, extracted: true },
      orderBy: { uploadedAt: "asc" },
    });
    return {
      template: loadTemplate(TEMPLATE),
      documents: documents.map((d) => ({ ...d, metadata: d.metadata as Record<string, string> | null })),
    };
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
