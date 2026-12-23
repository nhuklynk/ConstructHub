import { describe, expect, it } from "vitest";
import { formatPeriod, formatRate, formatVnd } from "./format";
import { parseVnd, percentToRate } from "./parse";

describe("percentToRate", () => {
  it.each([
    ["8", "0.08"],
    ["8,5", "0.085"],
    ["12.25", "0.1225"],
    ["0", "0"],
    ["100", "1"],
  ])("%s%% -> %s", (input, rate) => expect(percentToRate(input)).toBe(rate));

  it.each(["", "abc", "100.01", "1,234", "-5"])("rejects %j", (input) => expect(percentToRate(input)).toBeNull());
});

describe("parseVnd", () => {
  it("strips thousand separators", () => expect(parseVnd("12.500.000.000")).toBe("12500000000"));
  it("rejects decimals", () => expect(parseVnd("1000,5")).toBeNull());
});

describe("format", () => {
  it.each([
    ["0.08", "8%"],
    ["0.0800", "8%"],
    ["0.125", "12,5%"],
    ["1", "100%"],
    ["0.0005", "0,05%"],
    ["0", "0%"],
  ])("formatRate(%s) = %s", (rate, text) => expect(formatRate(rate, "vi")).toBe(text));

  it("shows one dash for an unknown period", () => {
    expect(formatPeriod(null, null)).toBe("—");
    expect(formatPeriod("2026-03-01T00:00:00.000Z", null)).toBe("01/03/2026 – —");
  });
  it("formats VND with dots", () => expect(formatVnd(12_500_000_000, "vi").replace(/\s/g, " ")).toBe("12.500.000.000 đ"));
  it("uses English separators in English", () => {
    expect(formatVnd(12_500_000_000, "en")).toBe("12,500,000,000 đ");
    expect(formatRate("0.125", "en")).toBe("12.5%");
  });
});
