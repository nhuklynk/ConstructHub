/**
 * Checklist templates (MVP spec, section 9.1).
 *
 * Templates are YAML files under ../templates, versioned in git and loaded into
 * ChecklistTemplateVersion. `condition` is kept as text here; evaluating it
 * against project data is the checklist engine's job (not built yet).
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";

export type Requirement = "REQUIRED" | "CONDITIONAL" | "OPTIONAL";
export type Scope = "CONTRACT" | "PER_BOQ_ITEM" | "PER_ACCEPTANCE" | "PER_VARIATION" | "PER_PAYMENT_PERIOD";
export type Milestone = "PAYMENT" | "SETTLEMENT";

export interface ChecklistItem {
  code: string;
  name: string;
  requirement: Requirement;
  condition?: string;
  scope: Scope;
  requiredAt: Milestone;
  /** Set and approved by a business authority; never inferred. */
  blocking: boolean;
  evidenceTypes: string[];
  basis?: string;
}

export interface ChecklistTemplate {
  code: string;
  version: number;
  effectiveFrom: string;
  items: ChecklistItem[];
}

const REQUIREMENTS: Requirement[] = ["REQUIRED", "CONDITIONAL", "OPTIONAL"];
const SCOPES: Scope[] = ["CONTRACT", "PER_BOQ_ITEM", "PER_ACCEPTANCE", "PER_VARIATION", "PER_PAYMENT_PERIOD"];
const MILESTONES: Milestone[] = ["PAYMENT", "SETTLEMENT"];

export function parseTemplate(text: string): ChecklistTemplate {
  const raw = parse(text, { schema: "failsafe" }) as Record<string, unknown>;
  const items = list(raw.items, "items").map((value, i) => parseItem(value, `items[${i}]`));

  const seen = new Set<string>();
  for (const item of items) {
    if (seen.has(item.code)) throw new Error(`Duplicate item code: ${item.code}`);
    seen.add(item.code);
  }

  const version = Number(text_(raw.version, "version"));
  if (!Number.isInteger(version) || version < 1) throw new Error("version must be a positive integer");

  return {
    code: text_(raw.code, "code"),
    version,
    effectiveFrom: text_(raw.effective_from, "effective_from"),
    items,
  };
}

function parseItem(value: unknown, path: string): ChecklistItem {
  const raw = value as Record<string, unknown>;
  const requirement = oneOf(raw.requirement, REQUIREMENTS, `${path}.requirement`);
  const condition = raw.condition === undefined ? undefined : text_(raw.condition, `${path}.condition`);
  if (requirement === "CONDITIONAL" && !condition) throw new Error(`${path}: CONDITIONAL item needs a condition`);

  return {
    code: text_(raw.code, `${path}.code`),
    name: text_(raw.name, `${path}.name`),
    requirement,
    condition,
    scope: oneOf(raw.scope, SCOPES, `${path}.scope`),
    requiredAt: oneOf(raw.required_at, MILESTONES, `${path}.required_at`),
    blocking: oneOf(raw.blocking, ["true", "false"], `${path}.blocking`) === "true",
    evidenceTypes: list(raw.evidence_types, `${path}.evidence_types`).map((v, i) =>
      text_(v, `${path}.evidence_types[${i}]`),
    ),
    basis: raw.basis === undefined ? undefined : text_(raw.basis, `${path}.basis`),
  };
}

function text_(value: unknown, path: string): string {
  if (typeof value !== "string" || value.trim() === "") throw new Error(`${path} is required`);
  return value.trim();
}

function list(value: unknown, path: string): unknown[] {
  if (!Array.isArray(value) || value.length === 0) throw new Error(`${path} must be a non-empty list`);
  return value;
}

function oneOf<T extends string>(value: unknown, allowed: readonly T[], path: string): T {
  if (!allowed.includes(value as T)) throw new Error(`${path} must be one of ${allowed.join(", ")}`);
  return value as T;
}

/** Reads a template shipped in this package, e.g. "road-new-construction.v1". */
export function loadTemplate(name: string): ChecklistTemplate {
  // __dirname is dist/ after build and src/ under vitest; templates/ sits beside both.
  return parseTemplate(readFileSync(join(__dirname, "..", "templates", `${name}.yaml`), "utf8"));
}
export * from "./document-types";
export * from "./document-types.v1";
export * from "./validate";
export * from "./samples";
export * from "./skills";

/** Reads a knowledge file for AI review shipped in this package, e.g. "dossier-review.v1". */
export function loadKnowledge(name: string): string {
  return readFileSync(join(__dirname, "..", "knowledge", `${name}.md`), "utf8");
}
