import { describe, expect, it } from "vitest";
import { type DossierDocumentInput, documentTypesV1, loadKnowledge, loadTemplate, sampleDossiers, skillFor, validateDossier } from "../src";

const template = loadTemplate("road-new-construction.v2");
let n = 0;
const doc = (itemCode: string, metadata: Record<string, string> | null): DossierDocumentInput => ({
  id: `d${++n}`,
  itemCode,
  fileName: `${itemCode}.pdf`,
  status: metadata ? "CONFIRMED" : "UPLOADED",
  metadata,
});

const good = () => sampleDossiers[0]!.documents.map((d) => doc(d.itemCode, d.metadata));
const run = (docs: DossierDocumentInput[], t = template) => validateDossier(t, documentTypesV1, docs);
const rules = (docs: DossierDocumentInput[]) => run(docs).filter((f) => f.severity !== "info").map((f) => f.rule);
const edit = (docs: DossierDocumentInput[], itemCode: string, values: Record<string, string>) =>
  docs.map((d) => (d.itemCode === itemCode ? { ...d, metadata: { ...d.metadata!, ...values } } : d));

describe("validateDossier", () => {
  it("finds nothing wrong in a complete, consistent dossier; empty conditional items are info only", () => {
    const findings = run(good());
    expect(findings.filter((f) => f.severity !== "info")).toEqual([]);
    expect(findings.map((f) => f.itemCode).sort()).toEqual(["CON-02", "CON-04", "LAB-02", "LAB-03"]);
  });

  it("reports a missing required item: warning, or error only when the expert marked it blocking", () => {
    const docs = good().filter((d) => d.itemCode !== "DIA-01");
    expect(run(docs).find((f) => f.itemCode === "DIA-01")).toMatchObject({ rule: "COMPLETENESS.MISSING", severity: "warning" });
    const blocking = { ...template, items: template.items.map((i) => (i.code === "DIA-01" ? { ...i, blocking: true } : i)) };
    expect(run(docs, blocking).find((f) => f.itemCode === "DIA-01")!.severity).toBe("error");
  });

  it("does not cross-check unconfirmed documents, and flags invalid confirmed values", () => {
    const docs = good().map((d) => (d.itemCode === "SET-01" ? { ...d, status: "UPLOADED" as const, metadata: null } : d));
    expect(rules(docs)).toEqual(["METADATA.UNCONFIRMED"]);
    expect(rules(edit(good(), "PRE-01", { handed_over_on: "20/01/2026" }))).toEqual(["METADATA.INVALID"]);
  });

  it("flags dates out of order", () => {
    expect(run(edit(good(), "PRE-01", { handed_over_on: "2026-01-10" })).find((f) => f.itemCode === "PRE-01")).toMatchObject({
      rule: "CHRONOLOGY.BEFORE_CONTRACT",
      message: "PRE-01.pdf: ngày 10/01/2026 trước ngày ký hợp đồng 15/01/2026.",
    });
    expect(rules(edit(good(), "ACC-01", { accepted_on: "2026-12-01" }))).toEqual(["CHRONOLOGY.ORDER"]);
    expect(rules(edit(good(), "ACC-02", { accepted_on: "2026-12-11" }))).toEqual(["CHRONOLOGY.ORDER"]);
    expect(rules(edit(good(), "DIA-01", { from_date: "2026-12-01" }))).toEqual(["CHRONOLOGY.DIARY_RANGE"]);
  });

  it("flags a failed lab test however it is written, and warns when the conclusion is unclear", () => {
    const lab = (result: string) => rules(edit(good(), "LAB-01", { result }));
    for (const failed of ["Không đạt", "Không đạt".normalize("NFD"), "KHONG DAT", "Chưa đạt yêu cầu", "Không phù hợp"]) {
      expect(lab(failed)).toEqual(["QUALITY.FAILED_TEST"]);
    }
    for (const passed of ["Đạt", "đạt yêu cầu.".normalize("NFD"), "Phù hợp"]) expect(lab(passed)).toEqual([]);
    for (const unclear of ["Xem phụ lục", "Đạt 2/3 mẫu"]) expect(lab(unclear)).toEqual(["QUALITY.UNCLEAR_RESULT"]);
  });

  it("counts an approval filed twice once, and flags copies that disagree", () => {
    // 500 000 000 approved; 900 000 000 claimed. Two copies must not make it 1 000 000 000.
    const docs = edit(good(), "SET-01", { variation_value: "900000000", remaining_value: "2900000000" });
    const approval = docs.find((d) => d.metadata?.issuer && d.metadata.value)!;
    const copy = (values: Record<string, string>) => [...docs, { ...approval, id: "copy", metadata: { ...approval.metadata!, ...values } }];
    expect(rules(copy({ number: ` ${approval.metadata!.number!.toLowerCase().normalize("NFD")} ` }))).toEqual(["VARIATION.UNAPPROVED"]);
    expect(rules(copy({ value: "900000000" }))).toEqual(["VARIATION.CONFLICT", "VARIATION.UNAPPROVED"]);
    expect(rules(copy({ number: "khác/2026" }))).toEqual([]);
  });

  it("flags unapproved variation and a wrong remaining value", () => {
    // 600 000 000 claimed, 500 000 000 approved; remaining stays 2 500 000 000 but should be 2 600 000 000.
    const findings = run(edit(good(), "SET-01", { variation_value: "600000000" })).filter((f) => f.severity === "error");
    expect(findings.map((f) => f.rule)).toEqual(["VARIATION.UNAPPROVED", "FINANCIAL.REMAINING"]);
    expect(findings[1]!.message).toContain("2.600.000.000 đ");
    expect(rules(edit(good(), "SET-01", { remaining_value: "2500000001" }))).toEqual(["FINANCIAL.REMAINING"]);
  });
});

describe("sampleDossiers", () => {
  it("the error sample shows each error it describes", () => {
    const docs = sampleDossiers[1]!.documents.map((d) => doc(d.itemCode, d.metadata));
    expect(rules(docs).sort()).toEqual(
      ["CHRONOLOGY.BEFORE_CONTRACT", "COMPLETENESS.MISSING", "FINANCIAL.REMAINING", "QUALITY.FAILED_TEST", "VARIATION.UNAPPROVED"].sort(),
    );
  });
});

describe("review skills", () => {
  it("picks the skill by template or document type, and every one picked has its file", () => {
    expect(loadKnowledge(skillFor(template.code)!)).toContain("Nghị định 37/2015/NĐ-CP");
    expect(skillFor("LAB_TEST_REPORT")).toBe("lab-test-review.v1");
    for (const { code } of documentTypesV1.types.filter((t) => t.code !== "AS_BUILT_DRAWING")) {
      expect(loadKnowledge(skillFor(code)!)).toContain("# Kiến thức");
    }
    expect(skillFor("AS_BUILT_DRAWING")).toBeUndefined();
    expect(skillFor("toString")).toBeUndefined();
  });
});
