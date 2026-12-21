// Thông tin cần ghi nhận của từng loại tài liệu (evidence_types trong checklist).
// BẢN NHÁP: chuyên gia nghiệp vụ phải duyệt. Sửa danh mục = tạo file version mới, không sửa file này.
// Số liệu ở đây là "tài liệu ghi gì", chỉ để đối chiếu; không bao giờ dùng trực tiếp để tính tiền.
import type { DocumentField, DocumentTypeSet } from "./document-types";

const guarantee: DocumentField[] = [
  { key: "number", label: "Số bảo lãnh", type: "text", required: true },
  { key: "issuer", label: "Ngân hàng phát hành", type: "text", required: true },
  { key: "amount", label: "Giá trị bảo lãnh", type: "vnd", required: true },
  { key: "valid_until", label: "Hiệu lực đến", type: "date", required: true },
];

export const documentTypesV1: DocumentTypeSet = {
  code: "DOCUMENT_TYPES",
  version: 1,
  effectiveFrom: "2026-12-21",
  types: [
    {
      code: "CONTRACT",
      name: "Hợp đồng thi công",
      fields: [
        { key: "number", label: "Số hợp đồng", type: "text", required: true },
        { key: "signed_on", label: "Ngày ký", type: "date", required: true },
        { key: "value", label: "Giá trị hợp đồng", type: "vnd", required: true },
      ],
    },
    {
      code: "CONTRACT_ADDENDUM",
      name: "Phụ lục hợp đồng",
      fields: [
        { key: "number", label: "Số phụ lục", type: "text", required: true },
        { key: "signed_on", label: "Ngày ký", type: "date", required: true },
        { key: "subject", label: "Nội dung điều chỉnh", type: "text", required: true },
        { key: "value_change", label: "Giá trị tăng thêm", type: "vnd", required: false },
      ],
    },
    { code: "PERFORMANCE_GUARANTEE", name: "Bảo lãnh thực hiện hợp đồng", fields: guarantee },
    { code: "ADVANCE_GUARANTEE", name: "Bảo lãnh tạm ứng", fields: guarantee },
    {
      code: "SITE_HANDOVER_RECORD",
      name: "Biên bản bàn giao mặt bằng",
      fields: [
        { key: "handed_over_on", label: "Ngày bàn giao", type: "date", required: true },
        { key: "chainage", label: "Phạm vi lý trình", type: "text", required: true },
      ],
    },
    {
      code: "WORK_ACCEPTANCE_RECORD",
      name: "Biên bản nghiệm thu công việc",
      fields: [
        { key: "number", label: "Số biên bản", type: "text", required: true },
        { key: "accepted_on", label: "Ngày nghiệm thu", type: "date", required: true },
        { key: "work_item", label: "Công việc / dòng BOQ", type: "text", required: true },
        { key: "chainage", label: "Lý trình", type: "text", required: false },
        { key: "quantity", label: "Khối lượng nghiệm thu", type: "quantity", required: true },
        { key: "unit", label: "Đơn vị", type: "text", required: true },
      ],
    },
    {
      code: "LAB_TEST_REPORT",
      name: "Phiếu kết quả thí nghiệm",
      fields: [
        { key: "number", label: "Số phiếu", type: "text", required: true },
        { key: "tested_on", label: "Ngày thí nghiệm", type: "date", required: true },
        { key: "laboratory", label: "Phòng thí nghiệm", type: "text", required: true },
        { key: "test_name", label: "Chỉ tiêu thí nghiệm", type: "text", required: true },
        { key: "result", label: "Kết luận (đạt / không đạt)", type: "text", required: true },
      ],
    },
    {
      code: "VARIATION_APPROVAL",
      name: "Văn bản chấp thuận phát sinh",
      fields: [
        { key: "number", label: "Số văn bản", type: "text", required: true },
        { key: "issued_on", label: "Ngày ban hành", type: "date", required: true },
        { key: "issuer", label: "Cơ quan ban hành", type: "text", required: true },
        { key: "subject", label: "Nội dung phát sinh", type: "text", required: true },
        { key: "value", label: "Giá trị được chấp thuận", type: "vnd", required: false },
      ],
    },
    {
      code: "PAYMENT_REQUEST",
      name: "Hồ sơ đề nghị thanh toán",
      fields: [
        { key: "period", label: "Đợt thanh toán số", type: "text", required: true },
        { key: "requested_on", label: "Ngày đề nghị", type: "date", required: true },
        { key: "requested_value", label: "Giá trị đề nghị", type: "vnd", required: true },
        { key: "certified_value", label: "Giá trị chủ đầu tư xác nhận", type: "vnd", required: true },
      ],
    },
    {
      code: "CONSTRUCTION_DIARY",
      name: "Nhật ký thi công xây dựng",
      fields: [
        { key: "volume", label: "Quyển số", type: "text", required: true },
        { key: "from_date", label: "Từ ngày", type: "date", required: true },
        { key: "to_date", label: "Đến ngày", type: "date", required: true },
      ],
    },
    {
      code: "AS_BUILT_DRAWING",
      name: "Bản vẽ hoàn công",
      fields: [
        { key: "drawing_no", label: "Số hiệu bản vẽ", type: "text", required: true },
        { key: "title", label: "Tên bản vẽ", type: "text", required: true },
        { key: "chainage", label: "Lý trình", type: "text", required: false },
        { key: "drawn_on", label: "Ngày lập", type: "date", required: true },
      ],
    },
    {
      code: "COMPLETION_ACCEPTANCE_RECORD",
      name: "Biên bản nghiệm thu hoàn thành",
      fields: [
        { key: "number", label: "Số biên bản", type: "text", required: true },
        { key: "accepted_on", label: "Ngày nghiệm thu", type: "date", required: true },
        { key: "scope", label: "Phạm vi nghiệm thu", type: "text", required: true },
        { key: "conclusion", label: "Kết luận", type: "text", required: true },
      ],
    },
    {
      code: "SETTLEMENT_STATEMENT",
      name: "Bảng tính giá trị quyết toán hợp đồng",
      fields: [
        { key: "prepared_on", label: "Ngày lập", type: "date", required: true },
        { key: "contract_value", label: "Giá trị thực hiện theo hợp đồng", type: "vnd", required: true },
        { key: "variation_value", label: "Giá trị phát sinh", type: "vnd", required: true },
        { key: "paid_value", label: "Giá trị đã thanh toán", type: "vnd", required: true },
        { key: "advance_outstanding", label: "Tạm ứng chưa thu hồi", type: "vnd", required: true },
        { key: "remaining_value", label: "Giá trị còn phải thanh toán", type: "vnd", required: true },
      ],
    },
  ],
};
