/**
 * Payment period calculation for unit-price contracts (MVP spec, section 8.2).
 *
 * Pure function: no database, no clock. The caller loads accepted quantities,
 * the effective ContractTerms and the previous locked period, then stores the
 * result as the period snapshot.
 */
import { type Decimal, applyRate, fromScaled, lineAmount, toScaled, toVnd } from "./decimal";

export interface PaymentTerms {
  /** Share of this period's value deducted to recover the advance (a). */
  advanceRecoveryRate: Decimal;
  /** Share of this period's value held back (r). */
  retentionRate: Decimal;
  /** VAT rate (t). */
  vatRate: Decimal;
}

export interface PaymentLineInput {
  /** BoqItem.stable_key, or the variation id for a new variation line. */
  key: string;
  /** Q_i(k): confirmed accepted quantity, cumulative to the cutoff date. */
  qtyCumulative: Decimal;
  /** Qmax_i: contract quantity plus approved variation quantity. */
  qtyMax: Decimal;
  /** P_i: unit price in VND effective at the cutoff date. */
  unitPrice: Decimal;
  /** Cumulative amount of this line in the previous locked period (0 for the first). */
  previousCumulativeAmount: number;
}

export interface PaymentPeriodInput {
  lines: PaymentLineInput[];
  terms: PaymentTerms;
  /** A: total advance received. */
  advanceTotal: number;
  /** R_prev: advance recovered in earlier periods. */
  advanceRecoveredBefore: number;
}

export interface PaymentLineResult {
  key: string;
  qtyBillable: string;
  /** Accepted quantity above Qmax: not paid, raises finding QTY-02. */
  qtyExcess: string;
  cumulativeAmount: number;
  amountThis: number;
}

export interface PaymentPeriodResult {
  lines: PaymentLineResult[];
  cumulativeValue: number;
  previousCumulativeValue: number;
  valueThis: number;
  advanceRecovery: number;
  retention: number;
  vat: number;
  amountDue: number;
  excessLineKeys: string[];
}

export function calculatePaymentPeriod(input: PaymentPeriodInput): PaymentPeriodResult {
  const lines = input.lines.map((l) => ({
    key: l.key,
    previous: BigInt(l.previousCumulativeAmount),
    ...priceLine(l.qtyCumulative, l.qtyMax, l.unitPrice),
  }));

  const cumulative = sum(lines.map((l) => l.amount));
  const previous = sum(lines.map((l) => l.previous));
  const valueThis = cumulative - previous;

  const advanceLeft = BigInt(input.advanceTotal - input.advanceRecoveredBefore);
  const advanceRecovery = clamp(applyRate(valueThis, input.terms.advanceRecoveryRate), 0n, advanceLeft);
  const retention = applyRate(valueThis, input.terms.retentionRate);
  const vat = applyRate(valueThis, input.terms.vatRate);

  return {
    lines: lines.map((l) => ({
      key: l.key,
      qtyBillable: fromScaled(l.billable),
      qtyExcess: fromScaled(l.excess),
      cumulativeAmount: toVnd(l.amount),
      amountThis: toVnd(l.amount - l.previous),
    })),
    cumulativeValue: toVnd(cumulative),
    previousCumulativeValue: toVnd(previous),
    valueThis: toVnd(valueThis),
    advanceRecovery: toVnd(advanceRecovery),
    retention: toVnd(retention),
    vat: toVnd(vat),
    amountDue: toVnd(valueThis + vat - advanceRecovery - retention),
    excessLineKeys: lines.filter((l) => l.excess > 0n).map((l) => l.key),
  };
}

/** Caps a quantity at Qmax and prices the billable part. Shared with settlement. */
export function priceLine(quantity: Decimal, qtyMax: Decimal, unitPrice: Decimal) {
  const qty = toScaled(quantity);
  const max = toScaled(qtyMax);
  const billable = qty < max ? qty : max;
  const excess = qty > max ? qty - max : 0n;
  return { billable, excess, amount: lineAmount(billable, unitPrice) };
}

export function sum(values: bigint[]): bigint {
  return values.reduce((total, v) => total + v, 0n);
}

function clamp(value: bigint, min: bigint, max: bigint): bigint {
  if (max < min) return min;
  return value < min ? min : value > max ? max : value;
}
