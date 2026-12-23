import { describe, expect, it } from "vitest";
import { calculatePaymentPeriod, calculateSettlement, toScaled, type PaymentPeriodInput } from "../src";

const terms = { advanceRecoveryRate: "0.2", retentionRate: "0.05", vatRate: "0.08" };

function period(overrides: Partial<PaymentPeriodInput> = {}): PaymentPeriodInput {
  return {
    terms,
    advanceTotal: 100_000_000,
    advanceRecoveredBefore: 0,
    lines: [
      { key: "A", qtyCumulative: "1000", qtyMax: "1500", unitPrice: 250_000, previousCumulativeAmount: 0 },
      { key: "B", qtyCumulative: "12.5", qtyMax: "20", unitPrice: 1_234_567, previousCumulativeAmount: 0 },
    ],
    ...overrides,
  };
}

describe("calculatePaymentPeriod", () => {
  it("computes the first period by hand-checked figures", () => {
    const r = calculatePaymentPeriod(period());
    // B: 12.5 x 1 234 567 = 15 432 087.5 -> 15 432 088 (half away from zero)
    expect(r.lines.map((l) => l.amountThis)).toEqual([250_000_000, 15_432_088]);
    expect(r.valueThis).toBe(265_432_088);
    expect(r.advanceRecovery).toBe(53_086_418); // 53 086 417.6
    expect(r.retention).toBe(13_271_604); // 13 271 604.4
    expect(r.vat).toBe(21_234_567); // 21 234 567.04
    expect(r.amountDue).toBe(220_308_633);
    expect(r.excessLineKeys).toEqual([]);
  });

  it("does not pay quantity above Qmax and reports it (QTY-02)", () => {
    const r = calculatePaymentPeriod(
      period({ lines: [{ key: "A", qtyCumulative: "1600", qtyMax: "1500", unitPrice: 250_000, previousCumulativeAmount: 0 }] }),
    );
    expect(r.lines[0]).toMatchObject({ qtyBillable: "1500", qtyExcess: "100", cumulativeAmount: 375_000_000 });
    expect(r.excessLineKeys).toEqual(["A"]);
  });

  it("caps advance recovery at the advance still outstanding", () => {
    const r = calculatePaymentPeriod(period({ advanceRecoveredBefore: 90_000_000 }));
    expect(r.advanceRecovery).toBe(10_000_000);
  });

  it("bills only the difference to the locked previous period when an addendum changes the price", () => {
    const r = calculatePaymentPeriod(
      period({
        lines: [{ key: "A", qtyCumulative: "1000", qtyMax: "1500", unitPrice: 250_000, previousCumulativeAmount: 200_000_000 }],
      }),
    );
    expect(r.previousCumulativeValue).toBe(200_000_000);
    expect(r.valueThis).toBe(50_000_000);
  });

  it("rounds negative amounts half away from zero (decrease variations)", () => {
    const r = calculatePaymentPeriod(
      period({ lines: [{ key: "V1", qtyCumulative: "-0.5", qtyMax: "0", unitPrice: 1, previousCumulativeAmount: 0 }] }),
    );
    expect(r.valueThis).toBe(-1);
    expect(r.advanceRecovery).toBe(0);
  });
});

describe("toScaled", () => {
  it("absorbs binary floating-point noise", () => {
    expect(toScaled(0.1 + 0.2)).toBe(3000n);
    expect(toScaled(0)).toBe(0n);
    expect(toScaled(10)).toBe(100_000n);
  });

  it("rejects more than 4 decimals", () => {
    expect(() => toScaled("1.23456")).toThrow();
  });
});

describe("calculateSettlement", () => {
  it("reconciles remaining = retention held - advance outstanding when all work was paid", () => {
    const r = calculateSettlement({
      lines: [
        { key: "A", qtyFinal: "1000", qtyMax: "1500", unitPrice: 250_000 },
        { key: "B", qtyFinal: "12.5", qtyMax: "20", unitPrice: 1_234_567 },
      ],
      vatRate: "0.08",
      advanceTotal: 100_000_000,
      advanceRecovered: 53_086_418,
      retentionHeld: 13_271_604,
      receivedAmounts: [220_308_633],
    });
    expect(r.valueFinal).toBe(286_666_655);
    expect(r.paid).toBe(320_308_633);
    expect(r.remaining).toBe(-33_641_978);
    expect(r.remaining).toBe(r.retentionHeld - r.advanceOutstanding);
  });
});
