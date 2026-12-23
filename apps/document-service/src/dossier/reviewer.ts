import { type ChecklistTemplate, type DocumentType, type Finding, loadKnowledge, skillFor } from "@constructhub/checklist";
import { Injectable } from "@nestjs/common";
import { LlmService } from "@constructhub/llm";
import { contentOf } from "./extractor";
import type { ParsedDocument } from "./parser";

const dossierSystem = (skill: string) => `Bạn là chuyên viên kiểm tra hồ sơ quyết toán hợp đồng thi công xây dựng ở Việt Nam.
Nhiệm vụ: đọc dữ liệu bộ hồ sơ và tìm các điểm sai, thiếu, mâu thuẫn hoặc bất thường mà danh sách kiểm tra theo rule chưa nêu.
Dùng phần KIẾN THỨC dưới đây làm căn cứ. Chỉ dựa vào dữ liệu được cung cấp; không bịa số liệu, ngày tháng hay văn bản.
Mỗi phát hiện ghi rõ tài liệu liên quan (documentId, itemCode nếu có), mô tả cụ thể kèm số liệu, căn cứ, và đề xuất xử lý.
Không có gì bất thường thì findings là danh sách rỗng.
Trong passed, nêu các điểm đã đối chiếu được và đúng theo KIẾN THỨC, kèm số liệu cụ thể. Không ghi điểm thiếu dữ liệu để đối chiếu, hoặc trái với lỗi đã phát hiện theo rule.

KIẾN THỨC:
${loadKnowledge(skill)}`;

const SCHEMA = {
  type: "object",
  properties: {
    findings: {
      type: "array",
      items: {
        type: "object",
        properties: {
          severity: { type: "string", enum: ["error", "warning", "info"] },
          itemCode: { type: ["string", "null"] },
          documentId: { type: ["string", "null"] },
          message: { type: "string", description: "Mô tả vấn đề, có số liệu cụ thể" },
          basis: { type: "string", description: "Căn cứ: mục kiến thức, quy định hoặc tài liệu đối chiếu" },
          suggestion: { type: "string", description: "Đề xuất xử lý" },
        },
        required: ["severity", "itemCode", "documentId", "message", "basis", "suggestion"],
        additionalProperties: false,
      },
    },
    passed: {
      type: "array",
      items: {
        type: "object",
        properties: {
          itemCode: { type: ["string", "null"] },
          message: { type: "string", description: "Điểm đúng, có số liệu cụ thể" },
          basis: { type: "string", description: "Căn cứ: mục kiến thức, quy định hoặc tài liệu đối chiếu" },
        },
        required: ["itemCode", "message", "basis"],
        additionalProperties: false,
      },
    },
  },
  required: ["findings", "passed"],
  additionalProperties: false,
};

const documentSystem = (type: DocumentType, skill: string) => `Bạn là chuyên viên kiểm tra hồ sơ công trình xây dựng ở Việt Nam.
Nhiệm vụ: đọc một tài liệu thuộc loại "${type.name}" và tìm các điểm sai, thiếu, mâu thuẫn ngay trong tài liệu đó.
Dùng phần KIẾN THỨC dưới đây làm căn cứ. Chỉ dựa vào nội dung tài liệu; không bịa số liệu, ngày tháng hay văn bản.
Khi chỉ nhận được phần chữ của tài liệu thì chữ ký, con dấu và hình ảnh không hiện ra; đừng báo thiếu các thứ đó.
Chỗ mờ hoặc không chắc chắn thì ghi "cần kiểm tra lại", mức info, không kết luận là lỗi.
Tài liệu không đúng loại thì trả về một phát hiện nói rõ điều đó. Không có gì bất thường thì findings là danh sách rỗng.

KIẾN THỨC:
${loadKnowledge(skill)}`;

const DOCUMENT_SCHEMA = {
  type: "object",
  properties: {
    findings: {
      type: "array",
      items: {
        type: "object",
        properties: {
          severity: { type: "string", enum: ["error", "warning", "info"] },
          location: { type: "string", description: "Vị trí trong tài liệu, ví dụ: Trang 2; Sheet QT, ô B7. Không rõ thì để rỗng" },
          message: { type: "string", description: "Mô tả vấn đề, có số liệu cụ thể" },
          basis: { type: "string", description: "Căn cứ: mục kiến thức hoặc chỗ đối chiếu trong tài liệu" },
          suggestion: { type: "string", description: "Đề xuất xử lý" },
        },
        required: ["severity", "location", "message", "basis", "suggestion"],
        additionalProperties: false,
      },
    },
  },
  required: ["findings"],
  additionalProperties: false,
};

export interface ReviewDocument {
  id: string;
  itemCode: string;
  fileName: string;
  status: string;
  metadata: unknown;
  extracted: unknown;
}

/** A point the AI checked and found right. */
export interface Passed {
  itemCode?: string;
  message: string;
  basis: string;
}

/** AI analysis of a whole dossier, on top of the rule findings. Suggestions only, for a person to judge. */
@Injectable()
export class Reviewer {
  constructor(private readonly llm: LlmService) {}

  async review(template: ChecklistTemplate, documents: ReviewDocument[], ruleFindings: Finding[]): Promise<{ findings: Finding[]; passed: Passed[] }> {
    const skill = skillFor(template.code);
    if (!skill) throw new Error(`No review skill for template ${template.code}`);
    const dossier = template.items.map((item) => ({
      itemCode: item.code,
      name: item.name,
      requirement: item.requirement,
      condition: item.condition,
      documents: documents
        .filter((d) => d.itemCode === item.code)
        .map((d) =>
          d.status === "CONFIRMED"
            ? { documentId: d.id, fileName: d.fileName, confirmed: d.metadata }
            : { documentId: d.id, fileName: d.fileName, unconfirmedAiDraft: d.extracted ?? null },
        ),
    }));
    const raw = await this.llm.ask({
      system: dossierSystem(skill),
      prompt: `BỘ HỒ SƠ (theo checklist ${template.code} v${template.version}):
${JSON.stringify(dossier, null, 1)}

ĐÃ PHÁT HIỆN THEO RULE (không lặp lại):
${JSON.stringify(ruleFindings.map((f) => f.message))}`,
      schema: SCHEMA,
    });
    const ids = new Set(documents.map((d) => d.id));
    const codes = new Set(template.items.map((i) => i.code));
    const passed = ((raw.passed ?? []) as Record<string, string | null>[]).map((p) => ({
      itemCode: p.itemCode && codes.has(p.itemCode) ? p.itemCode : undefined,
      message: String(p.message ?? ""),
      basis: String(p.basis ?? ""),
    }));
    const findings = ((raw.findings ?? []) as Record<string, string | null>[]).map((f) => ({
      rule: "AI.REVIEW",
      severity: (["error", "warning", "info"].includes(f.severity!) ? f.severity : "warning") as Finding["severity"],
      // Drop references the model made up.
      itemCode: f.itemCode && codes.has(f.itemCode) ? f.itemCode : undefined,
      documentId: f.documentId && ids.has(f.documentId) ? f.documentId : undefined,
      message: String(f.message ?? ""),
      suggestion: `${f.suggestion ?? ""}${f.basis ? ` (Căn cứ: ${f.basis})` : ""}`,
    }));
    return { findings, passed };
  }

  /** AI reads one document in full and checks it with its type's skill. Null when the type has no skill. */
  async reviewDocument(
    type: DocumentType | undefined,
    doc: ParsedDocument,
    ref: { itemCode: string; documentId: string },
  ): Promise<{ knowledge: string; findings: Finding[] } | null> {
    const skill = skillFor(type?.code);
    if (!type || !skill) return null;
    const raw = await this.llm.ask({
      system: documentSystem(type, skill),
      prompt: `Kiểm tra tài liệu này.${contentOf(doc)}`,
      file: doc.file,
      schema: DOCUMENT_SCHEMA,
    });
    const findings = ((raw.findings ?? []) as Record<string, string>[]).map((f) => ({
      rule: "AI.DOCUMENT",
      severity: (["error", "warning", "info"].includes(f.severity!) ? f.severity : "warning") as Finding["severity"],
      ...ref,
      message: `${f.location ? `${f.location}: ` : ""}${f.message ?? ""}`,
      suggestion: `${f.suggestion ?? ""}${f.basis ? ` (Căn cứ: ${f.basis})` : ""}`,
    }));
    return { knowledge: skill, findings };
  }
}
