import type { Locale } from "@/lib/i18n";

/** 12500000000 -> "12.500.000.000 đ", or "12,500,000,000 đ" in English */
export function formatVnd(amount: number | null, locale: Locale) {
  if (amount === null) return "—";
  return `${amount.toLocaleString(locale)} đ`;
}

/** API date (ISO, UTC midnight) -> "01/03/2026" */
export function formatDate(value: string | null | undefined) {
  if (!value) return "—";
  const [y, m, d] = value.slice(0, 10).split("-");
  return `${d}/${m}/${y}`;
}

/** "01/03/2026 – 30/06/2027", or one dash when neither end is known. */
export function formatPeriod(start: string | null, end: string | null) {
  return start || end ? `${formatDate(start)} – ${formatDate(end)}` : "—";
}

/** "0.0800" -> "8%", "0.125" -> "12,5%", or "12.5%" in English. Exact string arithmetic, no floats. */
export function formatRate(rate: string | null, locale: Locale) {
  if (rate === null) return "—";
  const [int = "0", frac = ""] = rate.split(".");
  const digits = (int + frac.padEnd(4, "0")).replace(/^0+(?=\d)/, "");
  const padded = digits.padStart(3, "0");
  const whole = padded.slice(0, -2).replace(/^0+(?=\d)/, "");
  const decimals = padded.slice(-2).replace(/0+$/, "");
  return `${whole || "0"}${decimals ? `${locale === "en" ? "." : ","}${decimals}` : ""}%`;
}

const MB = 1024 * 1024;
/** 1572864 -> "1,5 MB", or "1.5 MB" in English */
export function formatSize(bytes: number, locale: Locale) {
  if (bytes < MB) return `${Math.ceil(bytes / 1024)} KB`;
  return `${(bytes / MB).toLocaleString(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} MB`;
}
