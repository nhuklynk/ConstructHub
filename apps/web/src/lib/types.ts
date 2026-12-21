export type StructureType = "ROAD" | "BRIDGE" | "CULVERT";
export type WorkType = "NEW_CONSTRUCTION" | "UPGRADE" | "REPAIR";
export type ProjectRole = "MANAGER" | "DOCUMENT_CONTROLLER" | "ENGINEER" | "ACCOUNTANT" | "VIEWER";
export type ContractType = "UNIT_PRICE_FIXED" | "UNIT_PRICE_ADJUSTABLE" | "LUMP_SUM";

export interface User {
  id: string;
  email: string;
  name: string;
  isAdmin: boolean;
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
  myRole: ProjectRole | null;
}

export interface ProjectListItem extends Project {
  contractCount: number;
}

export interface ProjectDetail extends Project {
  members: { role: ProjectRole; user: Pick<User, "id" | "name" | "email"> }[];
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
  documents: DossierDocument[];
}

export interface Dossier {
  template: { code: string; version: number };
  items: DossierItem[];
}
