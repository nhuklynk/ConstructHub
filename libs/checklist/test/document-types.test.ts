import { describe, expect, it } from "vitest";
import { documentTypesV1 as set, loadTemplate, validateMetadata } from "../src";
const type = (code: string) => set.types.find((t) => t.code === code)!;

describe("documentTypesV1", () => {
  it("has a schema for every evidence type the checklist asks for", () => {
    const needed = new Set(loadTemplate("road-new-construction.v2").items.flatMap((i) => i.evidenceTypes));
    expect([...needed].filter((code) => !type(code))).toEqual([]);
  });

  it("has unique type codes and unique field keys per type", () => {
    const codes = set.types.map((t) => t.code);
    expect(new Set(codes).size).toBe(codes.length);
    for (const t of set.types) expect(new Set(t.fields.map((f) => f.key)).size).toBe(t.fields.length);
  });
});

describe("validateMetadata", () => {
  const acceptance = type("WORK_ACCEPTANCE_RECORD");
  const ok = { number: "NT-03", accepted_on: "2026-11-30", work_item: "Đào nền", quantity: "3500.1250", unit: "m3" };

  it("accepts complete, well-formed values", () => {
    expect(validateMetadata(acceptance, ok)).toEqual([]);
  });

  it("reports missing required fields and skips missing optional ones", () => {
    expect(validateMetadata(acceptance, { ...ok, number: "", chainage: undefined })).toEqual(["Số biên bản: bắt buộc"]);
  });

  it("rejects floats, 5 decimals, impossible dates, numbers and unknown keys", () => {
    expect(validateMetadata(acceptance, { ...ok, quantity: "1.23456" })).toEqual(["Khối lượng nghiệm thu: sai định dạng quantity"]);
    expect(validateMetadata(acceptance, { ...ok, accepted_on: "2026-02-30" })).toEqual(["Ngày nghiệm thu: sai định dạng date"]);
    expect(validateMetadata(acceptance, { ...ok, accepted_on: "2026-13-01" })).toEqual(["Ngày nghiệm thu: sai định dạng date"]);
    expect(validateMetadata(acceptance, { ...ok, quantity: 3500 })).toEqual(["Khối lượng nghiệm thu: sai định dạng quantity"]);
    expect(validateMetadata(acceptance, { ...ok, price: "1" })).toEqual(["price: không thuộc loại tài liệu WORK_ACCEPTANCE_RECORD"]);
  });

  it("takes VND only as a whole number", () => {
    const contract = type("CONTRACT");
    const base = { number: "01/HĐ", signed_on: "2026-01-15" };
    expect(validateMetadata(contract, { ...base, value: "15000000000" })).toEqual([]);
    expect(validateMetadata(contract, { ...base, value: "1500.5" })).toEqual(["Giá trị hợp đồng: sai định dạng vnd"]);
    expect(validateMetadata(contract, { ...base, value: "0150" })).toEqual(["Giá trị hợp đồng: sai định dạng vnd"]);
  });
});
