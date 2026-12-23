import { documentTypesV1, loadTemplate } from "@constructhub/checklist";
import { Type } from "class-transformer";
import { IsArray, IsInt, IsNotEmpty, IsObject, IsString, MaxLength, Min, ValidateNested } from "class-validator";

// shortcut: one template for every contract; pick per project type once bridge/culvert templates exist.
export const TEMPLATE = "road-new-construction.v2";

/** What the API returns about a document in the dossier. */
export const documentFields = {
  id: true, itemCode: true, fileName: true, mimeType: true, size: true, uploadedAt: true,
  status: true, extracted: true, metadata: true, confirmedAt: true, processing: true, processingNotes: true,
} as const;

/** The schema of the documents a checklist item asks for (its first evidence type). */
export function documentType(itemCode: string) {
  const code = loadTemplate(TEMPLATE).items.find((i) => i.code === itemCode)?.evidenceTypes[0];
  return documentTypesV1.types.find((t) => t.code === code);
}

/** What the dossier takes, by file extension; the browser's own MIME type is not trusted. AI cannot read the last three. */
export const UPLOAD_TYPES = new Map([
  [".pdf", { mimeType: "application/pdf", readable: true }],
  [".png", { mimeType: "image/png", readable: true }],
  [".jpg", { mimeType: "image/jpeg", readable: true }],
  [".jpeg", { mimeType: "image/jpeg", readable: true }],
  [".gif", { mimeType: "image/gif", readable: true }],
  [".webp", { mimeType: "image/webp", readable: true }],
  [".docx", { mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", readable: true }],
  [".xlsx", { mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", readable: true }],
  [".doc", { mimeType: "application/msword", readable: false }],
  [".xls", { mimeType: "application/vnd.ms-excel", readable: false }],
  [".dwg", { mimeType: "application/acad", readable: false }],
]);

export class UploadFileDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  fileName!: string;

  @IsInt()
  @Min(1)
  size!: number;
}

export class UploadRequestDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => UploadFileDto)
  files!: UploadFileDto[];
}

export class ConfirmDto {
  @IsObject()
  values!: Record<string, unknown>;
}
