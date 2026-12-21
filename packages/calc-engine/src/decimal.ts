/**
 * Fixed-point arithmetic for quantities, prices and rates.
 *
 * Quantities and rates carry at most 4 decimals (DB: decimal(18,4)); money is
 * whole VND. Everything is computed in bigint so 1234.5678 x 1 250 000 never
 * picks up floating-point error.
 */
export type Decimal = string | number;

export const SCALE = 4;
const FACTOR = 10n ** BigInt(SCALE);

export function toScaled(value: Decimal): bigint {
  const text = typeof value === "number" ? numberToPlain(value) : value.trim();
  const match = /^(-?)(\d+)(?:\.(\d+))?$/.exec(text);
  if (!match) throw new Error(`Invalid decimal: ${value}`);
  const [, sign, int = "0", frac = ""] = match;
  if (frac.length > SCALE) throw new Error(`More than ${SCALE} decimals: ${value}`);
  const scaled = BigInt(int) * FACTOR + BigInt(frac.padEnd(SCALE, "0"));
  return sign ? -scaled : scaled;
}

export function fromScaled(scaled: bigint): string {
  const negative = scaled < 0n;
  const abs = negative ? -scaled : scaled;
  const int = abs / FACTOR;
  const frac = (abs % FACTOR).toString().padStart(SCALE, "0").replace(/0+$/, "");
  return `${negative ? "-" : ""}${int}${frac ? `.${frac}` : ""}`;
}

/** Integer division rounded half away from zero, like Excel's ROUND. */
export function divRound(numerator: bigint, denominator: bigint): bigint {
  if (denominator <= 0n) throw new Error("Denominator must be positive");
  const quotient = numerator / denominator;
  const remainder = numerator % denominator;
  const absRemainder = remainder < 0n ? -remainder : remainder;
  if (2n * absRemainder >= denominator) return quotient + (numerator < 0n ? -1n : 1n);
  return quotient;
}

/** round(quantity x unitPrice) in whole VND. */
export function lineAmount(quantity: bigint, unitPrice: Decimal): bigint {
  return divRound(quantity * toScaled(unitPrice), FACTOR * FACTOR);
}

/** round(amount x rate) in whole VND. */
export function applyRate(amount: bigint, rate: Decimal): bigint {
  return divRound(amount * toScaled(rate), FACTOR);
}

export function toVnd(amount: bigint): number {
  const result = Number(amount);
  if (!Number.isSafeInteger(result)) throw new Error(`Amount out of range: ${amount}`);
  return result;
}

function numberToPlain(value: number): string {
  if (!Number.isFinite(value)) throw new Error(`Invalid decimal: ${value}`);
  // toFixed(10) absorbs binary noise such as 0.1 + 0.2 = 0.30000000000000004.
  return value.toFixed(10).replace(/(\.\d*?)0+$/, "$1").replace(/\.$/, "");
}
