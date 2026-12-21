/**
 * Contract settlement (MVP spec, section 8.3).
 *
 *   V_final   = V(all completed acceptance) x (1 + t)
 *   Paid      = A + sum(received per period)
 *   Remaining = V_final - Paid
 */
import { type Decimal, applyRate, fromScaled, toVnd } from "./decimal";
import { priceLine, sum } from "./payment";

export interface SettlementLineInput {
  key: string;
  /** Quantity accepted at completion. */
  qtyFinal: Decimal;
  qtyMax: Decimal;
  unitPrice: Decimal;
}

export interface SettlementInput {
  lines: SettlementLineInput[];
  vatRate: Decimal;
  /** A: total advance received. */
  advanceTotal: number;
  /** Total advance recovered across all periods. */
  advanceRecovered: number;
  /** Total retention held across all periods. */
  retentionHeld: number;
  /** Amount actually received for each payment period. */
  receivedAmounts: number[];
}

export interface SettlementResult {
  lines: { key: string; qtyBillable: string; qtyExcess: string; amount: number }[];
  valueExclVat: number;
  vat: number;
  valueFinal: number;
  paid: number;
  remaining: number;
  advanceOutstanding: number;
  retentionHeld: number;
  excessLineKeys: string[];
}

export function calculateSettlement(input: SettlementInput): SettlementResult {
  const lines = input.lines.map((l) => ({ key: l.key, ...priceLine(l.qtyFinal, l.qtyMax, l.unitPrice) }));
  const value = sum(lines.map((l) => l.amount));
  const vat = applyRate(value, input.vatRate);
  const valueFinal = value + vat;
  const paid = BigInt(input.advanceTotal) + sum(input.receivedAmounts.map(BigInt));

  return {
    lines: lines.map((l) => ({
      key: l.key,
      qtyBillable: fromScaled(l.billable),
      qtyExcess: fromScaled(l.excess),
      amount: toVnd(l.amount),
    })),
    valueExclVat: toVnd(value),
    vat: toVnd(vat),
    valueFinal: toVnd(valueFinal),
    paid: toVnd(paid),
    remaining: toVnd(valueFinal - paid),
    advanceOutstanding: input.advanceTotal - input.advanceRecovered,
    retentionHeld: input.retentionHeld,
    excessLineKeys: lines.filter((l) => l.excess > 0n).map((l) => l.key),
  };
}
