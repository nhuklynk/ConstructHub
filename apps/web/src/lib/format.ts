import type { ContractType, ProjectRole, StructureType, WorkType } from "./types";

export const structureTypeLabel: Record<StructureType, string> = {
  ROAD: "Đường",
  BRIDGE: "Cầu",
  CULVERT: "Cống",
};

export const workTypeLabel: Record<WorkType, string> = {
  NEW_CONSTRUCTION: "Xây mới",
  UPGRADE: "Nâng cấp, mở rộng",
  REPAIR: "Sửa chữa",
};

export const projectRoleLabel: Record<ProjectRole, string> = {
  MANAGER: "Quản lý dự án",
  DOCUMENT_CONTROLLER: "Cán bộ hồ sơ",
  ENGINEER: "Kỹ thuật / QA-QC",
  ACCOUNTANT: "Kế toán",
  VIEWER: "Xem",
};

export const contractTypeLabel: Record<ContractType, string> = {
  UNIT_PRICE_FIXED: "Đơn giá cố định",
  UNIT_PRICE_ADJUSTABLE: "Đơn giá điều chỉnh",
  LUMP_SUM: "Trọn gói",
};

const vnd = new Intl.NumberFormat("vi-VN");

/** 12500000000 -> "12.500.000.000 đ" */
export function formatVnd(amount: number | null) {
  if (amount === null) return "—";
  return `${vnd.format(amount)} đ`;
}

/** API date (ISO, UTC midnight) -> "01/03/2026" */
export function formatDate(value: string | null | undefined) {
  if (!value) return "—";
  const [y, m, d] = value.slice(0, 10).split("-");
  return `${d}/${m}/${y}`;
}

/** "0.0800" -> "8%", "0.125" -> "12,5%". Exact string arithmetic, no floats. */
export function formatRate(rate: string | null) {
  if (rate === null) return "—";
  const [int = "0", frac = ""] = rate.split(".");
  const digits = (int + frac.padEnd(4, "0")).replace(/^0+(?=\d)/, "");
  const padded = digits.padStart(3, "0");
  const whole = padded.slice(0, -2).replace(/^0+(?=\d)/, "");
  const decimals = padded.slice(-2).replace(/0+$/, "");
  return `${whole || "0"}${decimals ? `,${decimals}` : ""}%`;
}
