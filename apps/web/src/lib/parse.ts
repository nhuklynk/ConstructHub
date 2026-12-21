/** Form input helpers. Exact string arithmetic: money and rates never pass through floats. */

/** "8", "8,5", "12.25" (percent) -> "0.08", "0.085", "0.1225". Null if invalid or above 100%. */
export function percentToRate(input: string): string | null {
  const match = /^(\d{1,3})(?:[.,](\d{1,2}))?$/.exec(input.trim());
  if (!match) return null;
  const [, int = "0", frac = ""] = match;
  const hundredths = Number(int) * 100 + Number(frac.padEnd(2, "0"));
  if (hundredths > 10_000) return null;
  const digits = String(hundredths).padStart(5, "0"); // rate with 4 decimals
  const rate = `${digits.slice(0, 1)}.${digits.slice(1)}`.replace(/\.?0+$/, "");
  return rate === "" ? "0" : rate;
}

/** "12.500.000.000" or "12 500 000 000" -> "12500000000". Null if it has decimals or letters. */
export function parseVnd(input: string): string | null {
  const digits = input.trim().replace(/[.\s]/g, "");
  return /^\d{1,15}$/.test(digits) ? digits.replace(/^0+(?=\d)/, "") : null;
}

export function text(form: FormData, name: string) {
  return String(form.get(name) ?? "").trim();
}

export function optionalText(form: FormData, name: string) {
  return text(form, name) || undefined;
}
