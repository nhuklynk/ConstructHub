import { type DossierDocumentInput, type Finding, documentTypesV1, loadTemplate, validateDossier } from "@constructhub/checklist";
import { Injectable } from "@nestjs/common";
import { type AuthUser, PrismaService } from "@constructhub/service-kit";
import { randomUUID } from "node:crypto";
import { documentType, TEMPLATE } from "./dossier.model";
import { Extractor } from "./extractor";
import { DocumentParser, type ParsedDocument } from "./parser";
import { Reviewer } from "./reviewer";

/** Dossier check outside any project, for any signed-in user. Uploads are kept only while they are parsed. */
@Injectable()
export class SandboxService {
  constructor(
    private readonly parser: DocumentParser,
    private readonly extractor: Extractor,
    private readonly reviewer: Reviewer,
    private readonly prisma: PrismaService,
  ) {}

  template() {
    const template = loadTemplate(TEMPLATE);
    return {
      template: { code: template.code, version: template.version },
      items: template.items.map((item) => ({ ...item, fields: documentType(item.code)?.fields ?? [] })),
    };
  }

  /** The worker parses each upload, AI files and reads it, the rules check the values, then AI judges each file with its type's skill and the dossier as a whole. */
  async assess(user: AuthUser, uploads: Express.Multer.File[]) {
    const template = loadTemplate(TEMPLATE);
    const items = template.items.map((item) => ({ code: item.code, name: item.name, fields: documentType(item.code)?.fields ?? [] }));

    // Multer reads multipart file names as latin1; browsers send UTF-8 (Vietnamese names).
    const names = uploads.map((f) => Buffer.from(f.originalname, "latin1").toString("utf8"));
    const reads = await Promise.allSettled(
      uploads.map(async (f, i) => {
        const parsed = await this.parser.parse(names[i]!, f.mimetype, f.buffer);
        return { parsed, ...(await this.extractor.identify(items, parsed)) };
      }),
    );
    // One bad file must not lose the others; when all fail the cause is shared (no key, AI down).
    const failed = reads.find((r) => r.status === "rejected");
    if (failed && reads.every((r) => r.status === "rejected")) throw failed.reason;

    const files = await Promise.all(
      uploads.map(async (_, i) => {
        const read = reads[i]!;
        const file = { id: randomUUID(), fileName: names[i]! };
        if (read.status === "rejected") {
          return { ...file, itemCode: null, values: {}, sources: {}, error: (read.reason as Error).message, skill: null, findings: [] };
        }
        const { parsed, ...identified } = read.value;
        return { ...file, ...identified, error: null, ...(await this.reviewFile(identified.itemCode, file, parsed)) };
      }),
    );
    const read = files.flatMap((f) => (f.itemCode ? [{ ...f, itemCode: f.itemCode }] : []));

    // The rules only look at confirmed values. AI-read ones pass as such here because nothing is stored or used for payment.
    const documents: DossierDocumentInput[] = read.map((f) => ({
      id: f.id, itemCode: f.itemCode, fileName: f.fileName, status: "CONFIRMED", metadata: f.values,
    }));
    const ruleFindings = validateDossier(template, documentTypesV1, documents).map((f) =>
      f.rule === "METADATA.INVALID"
        ? { ...f, suggestion: "Tài liệu thiếu thông tin này hoặc AI không đọc rõ. Đối chiếu lại với file gốc." }
        : f,
    );
    const review = await this.reviewer.review(
      template,
      read.map((f) => ({ id: f.id, itemCode: f.itemCode, fileName: f.fileName, status: "UPLOADED", metadata: null, extracted: f.values })),
      ruleFindings,
    );
    await this.prisma.check.createMany({
      data: files.filter((f) => !f.error).map((f) => ({ kind: "DOCUMENT", itemCode: f.itemCode, userId: user.id })),
    });
    return {
      files: files.map(({ findings: _, ...f }) => f),
      findings: [...ruleFindings, ...files.flatMap((f) => f.findings), ...review.findings],
      passed: review.passed,
    };
  }

  /** The file against its type's skill. A failed check becomes a finding, so it neither loses the other results nor passes as clean. */
  private async reviewFile(
    itemCode: string | null,
    file: { id: string; fileName: string },
    parsed: ParsedDocument,
  ): Promise<{ skill: string | null; findings: Finding[] }> {
    if (!itemCode) return { skill: null, findings: [] };
    const ref = { itemCode, documentId: file.id };
    try {
      const review = await this.reviewer.reviewDocument(documentType(itemCode), parsed, ref);
      return {
        skill: review?.knowledge ?? null,
        findings: (review?.findings ?? []).map((f) => ({ ...f, message: `${file.fileName}: ${f.message}` })),
      };
    } catch (error) {
      const message = `${file.fileName}: AI chưa kiểm tra được riêng tài liệu này (${(error as Error).message}).`;
      return { skill: null, findings: [{ rule: "AI.DOCUMENT", severity: "warning", ...ref, message, suggestion: "Chạy đánh giá lại." }] };
    }
  }
}
