/**
 * Dossier validation (handoff section 11): checks a contract's dossier and lists what is wrong.
 * Pure: the caller passes the template, document types and documents; nothing is read here.
 *
 * Only values a person confirmed are checked across documents; AI drafts never are.
 * DRAFT rules: a business expert must approve each rule and its severity before real use.
 */
import type { ChecklistTemplate } from "./index";
import { type DocumentTypeSet, validateMetadata } from "./document-types";

export const VALIDATION_RULES_VERSION = 2;

export type Severity = "error" | "warning" | "info";

export interface Finding {
  rule: string;
  severity: Severity;
  message: string;
  suggestion: string;
  itemCode?: string;
  documentId?: string;
}

export interface DossierDocumentInput {
  id: string;
  itemCode: string;
  fileName: string;
  status: "UPLOADED" | "CONFIRMED";
  metadata: Record<string, string> | null;
}

interface Confirmed {
  doc: DossierDocumentInput;
  type: string;
  values: Record<string, string>;
}

/** The date field each document type is dated by. */
const DATE_FIELD: Record<string, string> = {
  CONTRACT: "signed_on",
  CONTRACT_ADDENDUM: "signed_on",
  SITE_HANDOVER_RECORD: "handed_over_on",
  WORK_ACCEPTANCE_RECORD: "accepted_on",
  LAB_TEST_REPORT: "tested_on",
  VARIATION_APPROVAL: "issued_on",
  PAYMENT_REQUEST: "requested_on",
  CONSTRUCTION_DIARY: "from_date",
  AS_BUILT_DRAWING: "drawn_on",
  COMPLETION_ACCEPTANCE_RECORD: "accepted_on",
  SETTLEMENT_STATEMENT: "prepared_on",
};

const fmt = (iso: string) => iso.split("-").reverse().join("/");
const vnd = (v: bigint) => `${v.toLocaleString("vi-VN")} đ`;

/** Lower case without accents, so both ways Unicode writes "đạt" (and an unaccented "dat") read the same. */
const plain = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/đ/g, "d").replace(/\s+/g, " ").trim();

export function validateDossier(
  template: ChecklistTemplate,
  types: DocumentTypeSet,
  documents: DossierDocumentInput[],
): Finding[] {
  const findings: Finding[] = [];
  const confirmed: Confirmed[] = [];

  // Completeness and metadata, item by item.
  for (const item of template.items) {
    const docs = documents.filter((d) => d.itemCode === item.code);
    if (docs.length === 0) {
      if (item.requirement === "REQUIRED") {
        findings.push({
          rule: "COMPLETENESS.MISSING",
          // Only an item the business expert marked blocking is an error.
          severity: item.blocking ? "error" : "warning",
          itemCode: item.code,
          message: `Thiếu tài liệu bắt buộc: ${item.name}.`,
          suggestion: "Tải lên tài liệu cho mục này.",
        });
      } else if (item.requirement === "CONDITIONAL") {
        findings.push({
          rule: "COMPLETENESS.CONDITIONAL",
          severity: "info",
          itemCode: item.code,
          message: `Chưa có ${item.name}. Mục này bắt buộc khi: ${item.condition ?? "có điều kiện áp dụng"}.`,
          suggestion: "Nếu điều kiện áp dụng với hợp đồng này, tải lên tài liệu.",
        });
      }
      continue;
    }
    const typeCode = item.evidenceTypes[0];
    const type = types.types.find((t) => t.code === typeCode);
    for (const doc of docs) {
      if (doc.status !== "CONFIRMED" || !doc.metadata) {
        findings.push({
          rule: "METADATA.UNCONFIRMED",
          severity: "warning",
          itemCode: item.code,
          documentId: doc.id,
          message: `${doc.fileName}: chưa xác nhận thông tin tài liệu, nên chưa kiểm tra được với các tài liệu khác.`,
          suggestion: "Mở tài liệu, kiểm tra các trường và bấm Xác nhận thông tin.",
        });
        continue;
      }
      const errors = type ? validateMetadata(type, doc.metadata) : [];
      if (errors.length > 0) {
        findings.push({
          rule: "METADATA.INVALID",
          severity: "error",
          itemCode: item.code,
          documentId: doc.id,
          message: `${doc.fileName}: ${errors.join("; ")}.`,
          suggestion: "Mở tài liệu và sửa thông tin đã xác nhận.",
        });
        continue;
      }
      if (typeCode) confirmed.push({ doc, type: typeCode, values: doc.metadata });
    }
  }

  const ofType = (code: string) => confirmed.filter((c) => c.type === code);
  // Required date fields are present on every confirmed document.
  const dated = (c: Confirmed) => c.values[DATE_FIELD[c.type] ?? ""] ?? "";

  // Chronology: nothing dated before the contract was signed; the order acceptance → completion → settlement holds.
  const contract = ofType("CONTRACT")[0];
  const signedOn = contract?.values.signed_on;
  if (signedOn) {
    for (const c of confirmed) {
      const date = dated(c);
      if (c !== contract && date && date < signedOn) {
        findings.push({
          rule: "CHRONOLOGY.BEFORE_CONTRACT",
          severity: "error",
          itemCode: c.doc.itemCode,
          documentId: c.doc.id,
          message: `${c.doc.fileName}: ngày ${fmt(date)} trước ngày ký hợp đồng ${fmt(signedOn)}.`,
          suggestion: "Kiểm tra lại ngày trên tài liệu hoặc ngày ký hợp đồng.",
        });
      }
    }
  }
  const order: [string, string, string][] = [
    ["WORK_ACCEPTANCE_RECORD", "COMPLETION_ACCEPTANCE_RECORD", "nghiệm thu công việc sau nghiệm thu hoàn thành"],
    ["COMPLETION_ACCEPTANCE_RECORD", "SETTLEMENT_STATEMENT", "nghiệm thu hoàn thành sau ngày lập quyết toán"],
  ];
  for (const [earlier, later, what] of order) {
    for (const b of ofType(later)) {
      for (const a of ofType(earlier)) {
        if (dated(a) > dated(b)) {
          findings.push({
            rule: "CHRONOLOGY.ORDER",
            severity: "error",
            itemCode: a.doc.itemCode,
            documentId: a.doc.id,
            message: `${a.doc.fileName} (${fmt(dated(a))}): ${what} (${b.doc.fileName}, ${fmt(dated(b))}).`,
            suggestion: "Kiểm tra lại ngày trên hai tài liệu.",
          });
        }
      }
    }
  }
  for (const d of ofType("CONSTRUCTION_DIARY")) {
    if (d.values.from_date! > d.values.to_date!) {
      findings.push({
        rule: "CHRONOLOGY.DIARY_RANGE",
        severity: "error",
        itemCode: d.doc.itemCode,
        documentId: d.doc.id,
        message: `${d.doc.fileName}: "Từ ngày" ${fmt(d.values.from_date!)} sau "Đến ngày" ${fmt(d.values.to_date!)}.`,
        suggestion: "Sửa lại khoảng ngày của quyển nhật ký.",
      });
    }
  }

  // Quality: a failed lab test, or a conclusion that is neither a clear pass nor a clear fail.
  for (const t of ofType("LAB_TEST_REPORT")) {
    const result = plain(t.values.result ?? "");
    if (/(khong|chua) ?(dat|phu hop)/.test(result)) {
      findings.push({
        rule: "QUALITY.FAILED_TEST",
        severity: "error",
        itemCode: t.doc.itemCode,
        documentId: t.doc.id,
        message: `${t.doc.fileName}: kết quả thí nghiệm "${t.values.test_name}" không đạt.`,
        suggestion: "Bổ sung kết quả thí nghiệm lại đạt yêu cầu hoặc biên bản xử lý.",
      });
    } else if (!/^(dat|phu hop)( yeu cau)?\.?$/.test(result)) {
      findings.push({
        rule: "QUALITY.UNCLEAR_RESULT",
        severity: "warning",
        itemCode: t.doc.itemCode,
        documentId: t.doc.id,
        message: `${t.doc.fileName}: kết luận "${t.values.result}" chưa rõ là đạt hay không đạt.`,
        suggestion: "Xem lại phiếu và ghi kết luận là Đạt hoặc Không đạt.",
      });
    }
  }

  // The same approval may be filed twice (a scan and a Word file); it counts once.
  const approvals = new Map<string, Confirmed>();
  for (const a of ofType("VARIATION_APPROVAL")) {
    const number = plain(a.values.number!).replace(/ /g, "");
    const first = approvals.get(number);
    if (!first) {
      approvals.set(number, a);
    } else if (BigInt(a.values.value ?? "0") !== BigInt(first.values.value ?? "0") || dated(a) !== dated(first)) {
      findings.push({
        rule: "VARIATION.CONFLICT",
        severity: "error",
        itemCode: a.doc.itemCode,
        documentId: a.doc.id,
        message: `${a.doc.fileName} trùng số văn bản ${a.values.number} với ${first.doc.fileName} nhưng khác giá trị hoặc ngày ban hành; chỉ tính ${first.doc.fileName}.`,
        suggestion: "Gỡ bản sai. Nếu là hai văn bản khác nhau, ghi số văn bản kèm năm để phân biệt.",
      });
    }
  }
  const approved = [...approvals.values()].reduce((sum, a) => sum + BigInt(a.values.value ?? "0"), 0n);

  // Settlement statement against the other documents.
  for (const s of ofType("SETTLEMENT_STATEMENT")) {
    const v = (k: string) => BigInt(s.values[k]!);
    if (v("variation_value") > approved) {
      findings.push({
        rule: "VARIATION.UNAPPROVED",
        severity: "error",
        itemCode: s.doc.itemCode,
        documentId: s.doc.id,
        message: `Giá trị phát sinh ${vnd(v("variation_value"))} lớn hơn tổng phát sinh được chấp thuận có văn bản ${vnd(approved)}.`,
        suggestion: "Chỉ đưa vào quyết toán phát sinh đã được chấp thuận; tải lên văn bản chấp thuận còn thiếu.",
      });
    }
    // Paid includes the advance, as in calc-engine's settlement.
    const expected = v("contract_value") + v("variation_value") - v("paid_value");
    if (v("remaining_value") !== expected) {
      findings.push({
        rule: "FINANCIAL.REMAINING",
        severity: "error",
        itemCode: s.doc.itemCode,
        documentId: s.doc.id,
        message: `Giá trị còn phải thanh toán ${vnd(v("remaining_value"))} khác giá trị thực hiện + phát sinh − đã thanh toán = ${vnd(expected)}.`,
        suggestion: "Kiểm tra lại các số trên bảng tính giá trị quyết toán.",
      });
    }
  }

  return findings;
}
