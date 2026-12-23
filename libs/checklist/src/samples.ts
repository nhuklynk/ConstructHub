/**
 * Test dossiers for the sandbox page and the validation tests: made-up data, never real records.
 * Each document is filed under a checklist item of road-new-construction.v2.
 */
export interface SampleDocument {
  itemCode: string;
  fileName: string;
  metadata: Record<string, string>;
}

export interface SampleDossier {
  name: string;
  description: string;
  documents: SampleDocument[];
}

// Settlement by hand: 10 000 000 000 + 500 000 000 − 8 000 000 000 = 2 500 000 000.
const complete: SampleDocument[] = [
  { itemCode: "CON-01", fileName: "Hợp đồng.pdf", metadata: { number: "15/2026/HĐ", signed_on: "2026-01-15", value: "10000000000" } },
  { itemCode: "CON-03", fileName: "Bảo lãnh thực hiện.pdf", metadata: { number: "BL-01", issuer: "VCB", amount: "1000000000", valid_until: "2027-06-30" } },
  { itemCode: "PRE-01", fileName: "BB bàn giao mặt bằng.pdf", metadata: { handed_over_on: "2026-01-20", chainage: "Km0-Km3" } },
  { itemCode: "ACC-01", fileName: "BB nghiệm thu NT-01.pdf", metadata: { number: "NT-01", accepted_on: "2026-06-30", work_item: "Đào nền", quantity: "3500.125", unit: "m3" } },
  { itemCode: "LAB-01", fileName: "Phiếu thí nghiệm TN-01.pdf", metadata: { number: "TN-01", tested_on: "2026-06-25", laboratory: "LAS-XD 1", test_name: "Độ chặt K95", result: "Đạt" } },
  { itemCode: "VAR-01", fileName: "QĐ phát sinh 07.pdf", metadata: { number: "QĐ-07", issued_on: "2026-07-01", issuer: "Chủ đầu tư", subject: "Thêm cống", value: "500000000" } },
  { itemCode: "PAY-01", fileName: "Đề nghị thanh toán đợt 1.pdf", metadata: { period: "1", requested_on: "2026-07-05", requested_value: "8000000000", certified_value: "8000000000" } },
  { itemCode: "ASB-01", fileName: "Bản vẽ hoàn công.pdf", metadata: { drawing_no: "HC-01", title: "Bình đồ hoàn công", drawn_on: "2026-11-20" } },
  { itemCode: "ACC-02", fileName: "BB nghiệm thu hoàn thành.pdf", metadata: { number: "NTHT-01", accepted_on: "2026-11-30", scope: "Toàn bộ", conclusion: "Đạt" } },
  { itemCode: "DIA-01", fileName: "Nhật ký thi công Q1.pdf", metadata: { volume: "1", from_date: "2026-01-20", to_date: "2026-11-30" } },
  {
    itemCode: "SET-01",
    fileName: "Bảng tính quyết toán.pdf",
    metadata: {
      prepared_on: "2026-12-10",
      contract_value: "10000000000",
      variation_value: "500000000",
      paid_value: "8000000000",
      advance_outstanding: "0",
      remaining_value: "2500000000",
    },
  },
];

const withErrors = complete
  .filter((d) => d.itemCode !== "DIA-01")
  .map((d): SampleDocument => {
    if (d.itemCode === "PRE-01") return { ...d, metadata: { ...d.metadata, handed_over_on: "2026-01-10" } };
    if (d.itemCode === "LAB-01") return { ...d, metadata: { ...d.metadata, result: "Không đạt" } };
    if (d.itemCode === "SET-01") return { ...d, metadata: { ...d.metadata, variation_value: "600000000" } };
    return d;
  });

export const sampleDossiers: SampleDossier[] = [
  { name: "Hồ sơ đầy đủ, hợp lệ", description: "Đủ tài liệu bắt buộc, ngày tháng và số liệu khớp nhau.", documents: complete },
  {
    name: "Hồ sơ có lỗi",
    description: "Thiếu nhật ký thi công, bàn giao mặt bằng trước ngày ký, thí nghiệm không đạt, phát sinh vượt mức được duyệt.",
    documents: withErrors,
  },
];
