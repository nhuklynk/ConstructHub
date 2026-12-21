"use client";

import { useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { Field } from "@/components/field";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import type { DocumentField, DossierDocument } from "@/lib/types";
import { confirmDocument, extractDocument, removeDocument, uploadDocuments } from "../../../../actions";

/** "/projects/:p/contracts/:c" -> [p, c] */
function ids(base: string) {
  const [, , projectId = "", , contractId = ""] = base.split("/");
  return [projectId, contractId] as const;
}

export function UploadButton({ base, itemCode }: { base: string; itemCode: string }) {
  const input = useRef<HTMLInputElement>(null);
  const [pending, startTransition] = useTransition();

  return (
    <>
      <input
        ref={input}
        type="file"
        multiple
        hidden
        aria-label={`Chọn file cho mục ${itemCode}`}
        onChange={(e) => {
          const files = [...(e.currentTarget.files ?? [])];
          e.currentTarget.value = "";
          if (files.length === 0) return;
          const form = new FormData();
          for (const f of files) form.append("files", f);
          startTransition(async () => {
            const [projectId, contractId] = ids(base);
            const result = await uploadDocuments(projectId, contractId, itemCode, form);
            if (result.error) toast.error(result.error);
            else toast.success(`Đã tải lên ${files.length} file.`);
          });
        }}
      />
      <Button size="sm" variant="outline" disabled={pending} onClick={() => input.current?.click()}>
        {pending ? "Đang tải lên…" : "Tải lên"}
      </Button>
    </>
  );
}

export function RemoveDocumentButton({ base, documentId, fileName }: { base: string; documentId: string; fileName: string }) {
  const [pending, startTransition] = useTransition();
  return (
    <Button
      size="xs"
      variant="ghost"
      disabled={pending}
      className="text-muted-foreground"
      onClick={() => {
        if (!confirm(`Gỡ "${fileName}" khỏi bộ hồ sơ? File gốc vẫn được lưu trong lịch sử.`)) return;
        startTransition(async () => {
          const [projectId, contractId] = ids(base);
          const result = await removeDocument(projectId, contractId, documentId);
          if (result.error) toast.error(result.error);
        });
      }}
    >
      Gỡ
    </Button>
  );
}

const FIELD_HINT = { text: "", date: "", vnd: "Số nguyên VND, chỉ chữ số", quantity: "Tối đa 4 chữ số thập phân, dấu chấm" } as const;

/**
 * Opens a dossier file in a dialog: PDFs and images render in place, anything else offers a download.
 * Beside the file, the document's fields: AI can draft them, a person checks and confirms.
 */
export function PreviewDialog({
  base,
  doc,
  fields,
  canExtract,
  canConfirm,
}: {
  base: string;
  doc: DossierDocument;
  fields: DocumentField[];
  canExtract: boolean;
  canConfirm: boolean;
}) {
  const url = `/download${base}/documents/${doc.id}/file`;
  const kind = doc.mimeType === "application/pdf" ? "pdf" : /^image\/(png|jpeg|gif|webp)$/.test(doc.mimeType) ? "image" : null;
  return (
    <Dialog>
      <DialogTrigger render={<button type="button" className="text-left hover:underline" />}>{doc.fileName}</DialogTrigger>
      <DialogContent className="flex h-[90vh] flex-col sm:max-w-6xl">
        <DialogHeader>
          <DialogTitle className="pr-8">{doc.fileName}</DialogTitle>
        </DialogHeader>
        <div className="flex min-h-0 flex-1 gap-4">
          <div className="min-h-0 flex-1 overflow-auto rounded-lg border bg-muted/30">
            {kind === "pdf" && <iframe src={`${url}?inline=1`} title={doc.fileName} className="size-full" />}
            {kind === "image" && (
              // eslint-disable-next-line @next/next/no-img-element -- auth-protected file, next/image cannot fetch it
              <img src={`${url}?inline=1`} alt={doc.fileName} className="mx-auto max-h-full object-contain" />
            )}
            {!kind && <p className="p-10 text-center text-muted-foreground">Không xem trước được loại file này. Tải về để mở.</p>}
          </div>
          {fields.length > 0 && (
            <ReviewPanel base={base} doc={doc} fields={fields} canExtract={canExtract && kind !== null} canConfirm={canConfirm} />
          )}
        </div>
        <DialogFooter>
          <a href={url} className={buttonVariants({ variant: "outline" })}>
            Tải về
          </a>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ReviewPanel({
  base,
  doc,
  fields,
  canExtract,
  canConfirm,
}: {
  base: string;
  doc: DossierDocument;
  fields: DocumentField[];
  canExtract: boolean;
  canConfirm: boolean;
}) {
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(fields.map((f) => [f.key, doc.metadata?.[f.key] ?? doc.extracted?.[f.key] ?? ""])),
  );
  const [fromAi, setFromAi] = useState(!doc.metadata && !!doc.extracted);
  const [pending, startTransition] = useTransition();
  const [projectId, contractId] = ids(base);

  return (
    <form
      className="flex w-80 shrink-0 flex-col gap-3 overflow-auto"
      onSubmit={(e) => {
        e.preventDefault();
        startTransition(async () => {
          const result = await confirmDocument(projectId, contractId, doc.id, values);
          if (result.error) toast.error(result.error);
          else {
            setFromAi(false);
            toast.success("Đã xác nhận thông tin tài liệu.");
          }
        });
      }}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="font-medium">Thông tin tài liệu</span>
        {doc.status === "CONFIRMED" ? <Badge>Đã xác nhận</Badge> : <Badge variant="outline">Chưa xác nhận</Badge>}
      </div>
      {canExtract && (
        <Button
          type="button"
          variant="outline"
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              const result = await extractDocument(projectId, contractId, doc.id);
              if (result.error || !result.extracted) return void toast.error(result.error ?? "AI không đọc được.");
              setValues(Object.fromEntries(fields.map((f) => [f.key, result.extracted![f.key] ?? ""])));
              setFromAi(true);
              toast.success("AI đã điền bản nháp. Kiểm tra từng trường trước khi xác nhận.");
            })
          }
        >
          {pending ? "Đang xử lý…" : "AI đọc file"}
        </Button>
      )}
      {fromAi && (
        <p className="rounded-md bg-amber-50 p-2 text-xs text-amber-900">
          Bản nháp do AI đọc. Đối chiếu với file bên trái; trường trống là AI không tìm thấy.
        </p>
      )}
      {fields.map((f) => (
        <Field key={f.key} label={f.required ? `${f.label} *` : f.label} hint={FIELD_HINT[f.type] || undefined}>
          <Input
            type={f.type === "date" ? "date" : "text"}
            inputMode={f.type === "vnd" || f.type === "quantity" ? "decimal" : undefined}
            value={values[f.key] ?? ""}
            readOnly={!canConfirm}
            onChange={(e) => setValues((v) => ({ ...v, [f.key]: e.target.value }))}
          />
        </Field>
      ))}
      {canConfirm && (
        <Button type="submit" disabled={pending}>
          {doc.status === "CONFIRMED" ? "Lưu thay đổi" : "Xác nhận thông tin"}
        </Button>
      )}
    </form>
  );
}
