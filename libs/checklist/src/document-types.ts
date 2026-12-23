/**
 * What each document type (a checklist `evidence_types` code) must record.
 * Values are strings so money and quantities never pass through floats.
 */
export type FieldType = "text" | "date" | "vnd" | "quantity";

export interface DocumentField {
  key: string;
  label: string;
  type: FieldType;
  required: boolean;
}

export interface DocumentType {
  code: string;
  name: string;
  fields: DocumentField[];
}

export interface DocumentTypeSet {
  code: string;
  version: number;
  effectiveFrom: string;
  types: DocumentType[];
}

const FORMATS: Record<FieldType, (v: string) => boolean> = {
  text: (v) => v.trim() !== "",
  date: (v) => /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)) && new Date(`${v}T00:00:00Z`).toISOString().startsWith(v),
  vnd: (v) => /^(0|[1-9]\d*)$/.test(v),
  quantity: (v) => /^(0|[1-9]\d*)(\.\d{1,4})?$/.test(v),
};

/** Problems with a document's recorded values, in Vietnamese; empty means valid. Unknown keys are rejected. */
export function validateMetadata(type: DocumentType, values: Record<string, unknown>): string[] {
  const errors: string[] = [];
  for (const key of Object.keys(values)) {
    if (!type.fields.some((f) => f.key === key)) errors.push(`${key}: không thuộc loại tài liệu ${type.code}`);
  }
  for (const field of type.fields) {
    const value = values[field.key];
    if (value === undefined || value === "") {
      if (field.required) errors.push(`${field.label}: bắt buộc`);
    } else if (typeof value !== "string" || !FORMATS[field.type](value)) {
      errors.push(`${field.label}: sai định dạng ${field.type}`);
    }
  }
  return errors;
}
