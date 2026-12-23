/**
 * Which review skill (a file in ../knowledge) AI uses, by checklist template code or document type code.
 * The code picks the skill, not the model, so the same document is always judged by the same criteria.
 * To add one: write knowledge/<name>.v1.md, then add a line here. To change one: write .v2.md and point here.
 */
const SKILLS: Record<string, string> = {
  // Whole dossiers
  ROAD_NEW_CONSTRUCTION: "dossier-review.v1",
  // Single documents. No AS_BUILT_DRAWING: the parser turns PDFs into text, and a drawing must be seen (see /drawings).
  CONTRACT: "contract-review.v1",
  CONTRACT_ADDENDUM: "addendum-review.v1",
  PERFORMANCE_GUARANTEE: "guarantee-review.v1",
  ADVANCE_GUARANTEE: "guarantee-review.v1",
  SITE_HANDOVER_RECORD: "site-handover-review.v1",
  WORK_ACCEPTANCE_RECORD: "work-acceptance-review.v1",
  LAB_TEST_REPORT: "lab-test-review.v1",
  VARIATION_APPROVAL: "variation-review.v1",
  PAYMENT_REQUEST: "payment-request-review.v1",
  CONSTRUCTION_DIARY: "diary-review.v1",
  COMPLETION_ACCEPTANCE_RECORD: "completion-acceptance-review.v1",
  SETTLEMENT_STATEMENT: "settlement-review.v1",
};

/** The review skill for a checklist template or document type; undefined when it has none yet. */
export function skillFor(code: string | undefined): string | undefined {
  return code !== undefined && Object.hasOwn(SKILLS, code) ? SKILLS[code] : undefined;
}
