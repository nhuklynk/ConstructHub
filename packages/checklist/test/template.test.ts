import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { loadTemplate, parseTemplate } from "../src";

const templatePath = fileURLToPath(new URL("../templates/road-new-construction.v1.yaml", import.meta.url));

describe("road-new-construction template", () => {
  it("parses and keeps the baseline items", () => {
    const t = parseTemplate(readFileSync(templatePath, "utf8"));
    expect(t).toMatchObject({ code: "ROAD_NEW_CONSTRUCTION", version: 1, effectiveFrom: "2026-12-20" });
    expect(t.items).toHaveLength(13);
    expect(t.items.find((i) => i.code === "CON-04")).toMatchObject({
      requirement: "CONDITIONAL",
      condition: "contract.terms.advance_rate > 0",
      blocking: false,
    });
  });
});

describe("parseTemplate", () => {
  it("rejects a conditional item without a condition", () => {
    const yaml = `code: X
version: 1
effective_from: 2026-01-01
items:
  - code: A
    name: A
    requirement: CONDITIONAL
    scope: CONTRACT
    required_at: PAYMENT
    blocking: false
    evidence_types: [T]
`;
    expect(() => parseTemplate(yaml)).toThrow(/needs a condition/);
  });
});

describe("loadTemplate", () => {
  it("loads a shipped template by name", () => {
    expect(loadTemplate("road-new-construction.v1").items).toHaveLength(13);
  });
});
