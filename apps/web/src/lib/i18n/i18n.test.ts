import { describe, expect, it } from "vitest";
import en from "../../../public/locales/en.json";
import viJson from "../../../public/locales/vi.json";
import { toLocale, translator } from "./index";

const vi = translator("vi");
const english = translator("en");

describe("translator", () => {
  it("fills placeholders in both languages", () => {
    expect(vi("dashboard.contractCount", { n: 1 })).toBe("1 hợp đồng");
    expect(english("dashboard.contractCount", { n: 1 })).toBe("1 contract");
    expect(english("dashboard.contractCount", { n: 0 })).toBe("0 contracts");
  });
  it("does not fill placeholders inside a value", () => expect(vi("common.removeName", { name: "{n}", n: 5 })).toBe("Gỡ {n}"));
  it("translates known API text and leaves the rest", () => {
    expect(english.known("Chưa chọn file.")).toBe("No file chosen.");
    expect(english.known("Kế toán")).toBe("Accountant");
    expect(english.known("Đóng")).toBe("Đóng"); // a page text, not an API one
    expect(english.known("toString")).toBe("toString");
  });
  it("falls back to Vietnamese for an unknown cookie", () => expect(toLocale("fr")).toBe("vi"));
});

it("has the same keys in both files", () => expect(Object.keys(viJson)).toEqual(Object.keys(en)));

it.each(Object.keys(en) as (keyof typeof en)[])("%s has the same placeholders in both languages", (key) => {
  const names = (text: string) => [...new Set(text.match(/\{\w+\}/g))].sort();
  const texts = [en[key], viJson[key]].flat();
  for (const text of texts) expect(names(text)).toEqual(names(texts[0]!));
});
