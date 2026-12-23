export type StructureType = "ROAD" | "BRIDGE" | "CULVERT";
export type WorkType = "NEW_CONSTRUCTION" | "UPGRADE" | "REPAIR";
export type Permission =
  | "PROJECT_EDIT"
  | "PROJECT_DELETE"
  | "MEMBER_MANAGE"
  | "CONTRACT_EDIT"
  | "DOCUMENT_UPLOAD"
  | "DOCUMENT_CONFIRM"
  | "DOCUMENT_REMOVE";
export type ContractType = "UNIT_PRICE_FIXED" | "UNIT_PRICE_ADJUSTABLE" | "LUMP_SUM";

export interface User {
  id: string;
  email: string;
  name: string;
  isAdmin: boolean;
}

/** The signed-in user. */
export interface Me extends User {
  /** For hiding buttons only; the API checks again. Admins have all of them. */
  permissions: Permission[];
}

/** Someone in the user directory. */
export interface Account extends User {
  active: boolean;
  /** Signed up with Google, not approved yet. */
  pending: boolean;
  role: Pick<Role, "id" | "name">;
}

export interface Role {
  id: string;
  /** Default roles have a Vietnamese name the dictionary knows: show it with t.known(). */
  name: string;
  isDefault: boolean;
  permissions: Permission[];
  userCount: number;
}

export interface Project {
  id: string;
  code: string;
  name: string;
  structureType: StructureType;
  workType: WorkType;
  fundingSource: string | null;
  location: string | null;
  route: string | null;
  startDate: string | null;
  endDate: string | null;
}

export interface ProjectListItem extends Project {
  contractCount: number;
}

export interface ProjectDetail extends Project {
  members: { user: User & { role: Pick<Role, "name"> } }[];
}

export interface ContractTerms {
  id: string;
  effectiveFrom: string;
  advanceRate: string;
  recoveryRate: string;
  retentionRate: string;
  plannedPeriods: number | null;
  note: string | null;
}

export interface Contract {
  id: string;
  number: string;
  title: string | null;
  signedDate: string | null;
  type: ContractType | null;
  /** Whole VND. Null until someone enters the contract figures. */
  valueExclVat: number | null;
  vatRate: string | null;
  startDate: string | null;
  endDate: string | null;
  terms?: ContractTerms[];
}

export interface DossierDocument {
  id: string;
  itemCode: string;
  fileName: string;
  mimeType: string;
  size: number;
  uploadedAt: string;
  status: "UPLOADED" | "CONFIRMED";
  /** AI draft, a suggestion only. */
  extracted: Record<string, string | null> | null;
  /** Values a person confirmed. */
  metadata: Record<string, string> | null;
  confirmedAt: string | null;
  /** How far AI's background reading got; null for files uploaded before it existed. */
  processing: "NOT_STARTED" | "PROCESSING" | "PASSED" | "NEEDS_REVIEW" | "FAILED" | "SKIPPED" | null;
  /** Why it ended in NEEDS_REVIEW or FAILED. */
  processingNotes: string[];
}

export interface DocumentField {
  key: string;
  label: string;
  type: "text" | "date" | "vnd" | "quantity";
  required: boolean;
}

export interface DossierItem {
  code: string;
  name: string;
  requirement: "REQUIRED" | "CONDITIONAL" | "OPTIONAL";
  condition?: string;
  requiredAt: "PAYMENT" | "SETTLEMENT";
  evidenceTypes: string[];
  /** What a document filed here must record; empty when the type has no schema yet. */
  fields: DocumentField[];
  /** The criteria AI checks one such document by; null when the type has none yet. */
  skill: string | null;
  documents: DossierDocument[];
  /** Files on their way to storage, and those that did not get there in the last day. */
  uploads: { id: string; itemCode: string; fileName: string; status: "ACCEPTED" | "FAILED" }[];
}

export interface Dossier {
  template: { code: string; version: number };
  items: DossierItem[];
}

export interface Finding {
  rule: string;
  severity: "error" | "warning" | "info";
  message: string;
  suggestion: string;
  itemCode?: string;
  documentId?: string;
}

/** How many files AI has checked: everyone's for an admin, otherwise the user's own. */
export interface CheckSummary {
  drawings: number;
  documents: number;
  types: { code: string; name: string; count: number }[];
  /** The last 30 days in Vietnam time, oldest first, days without checks included. */
  days: { date: string; documents: number; drawings: number }[];
}

/** AI's check of uploaded files that belong to no project. */
export interface Assessment {
  files: { id: string; fileName: string; itemCode: string | null; values: Record<string, string>; sources: Record<string, string>; error: string | null; skill: string | null }[];
  findings: Finding[];
  passed: { itemCode?: string; message: string; basis: string }[];
}

export interface Sandbox {
  template: { code: string; version: number };
  items: (Omit<DossierItem, "documents" | "skill">)[];
}
