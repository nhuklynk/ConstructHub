"use client";

import { ClipboardCheckIcon, DownloadIcon, FileTextIcon, Loader2Icon, ScanSearchIcon, UploadIcon } from "lucide-react";
import { useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { ConfirmButton } from "@/components/confirm-button";
import { Field } from "@/components/field";
import { FindingList } from "@/components/findings";
import { ErrorNote, SuccessNote } from "@/components/page";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import type { DossierDocument, DossierItem, Finding } from "@/types";
import { confirmDocument, extractDocument, removeDocument, reviewDocument } from "@/services/actions";
import { uploadable, uploadFiles } from "@/services/upload";
import { DOSSIER_FILE_TYPES } from "@/constants/uploads";
import { ProcessingBadge, processingActive } from "./processing";
import { useT } from "@/hooks/use-t";

/** "/projects/:p/contracts/:c" -> [p, c] */
function ids(base: string) {
  const [, , projectId = "", , contractId = ""] = base.split("/");
  return [projectId, contractId] as const;
}

export function UploadButton({ base, itemCode }: { base: string; itemCode: string }) {
  const t = useT();
  const input = useRef<HTMLInputElement>(null);
  const [pending, startTransition] = useTransition();

  return (
    <>
      <input
        ref={input}
        type="file"
        multiple
        hidden
        accept={DOSSIER_FILE_TYPES}
        aria-label={t("document.chooseFor", { code: itemCode })}
        onChange={(e) => {
          const files = [...(e.currentTarget.files ?? [])];
          e.currentTarget.value = "";
          if (files.length === 0) return;
          if (!uploadable(files)) {
            toast.error(t("api.uploadRules"));
            return;
          }
          startTransition(async () => {
            const [projectId, contractId] = ids(base);
            const { error, failed } = await uploadFiles(projectId, contractId, itemCode, files);
            if (error) toast.error(error);
            else if (failed.length > 0) toast.error(t("document.uploadFailed", { names: failed.join(", ") }));
            else toast.success(t("document.uploaded", { n: files.length }));
          });
        }}
      />
      <Button size="sm" variant="outline" disabled={pending} onClick={() => input.current?.click()} aria-label={t("document.uploadFor", { code: itemCode })}>
        {pending ? <Loader2Icon className="animate-spin" /> : <UploadIcon />}
        {pending ? t("document.uploading") : t("document.upload")}
      </Button>
    </>
  );
}

export function RemoveDocumentButton({ base, documentId, fileName }: { base: string; documentId: string; fileName: string }) {
  const t = useT();
  return (
    <ConfirmButton
      size="xs"
      variant="ghost"
      className="text-muted-foreground"
      aria-label={t("common.removeName", { name: fileName })}
      title={t("document.removeConfirm", { name: fileName })}
      description={t("document.removeHint")}
      confirmLabel={t("document.remove")}
      onConfirm={async () => {
        const [projectId, contractId] = ids(base);
        const result = await removeDocument(projectId, contractId, documentId);
        if (!result.error) toast.success(t("common.removedName", { name: fileName }));
        return result.error;
      }}
    >
      {t("common.remove")}
    </ConfirmButton>
  );
}

const FIELD_HINT = { text: null, date: null, vnd: "document.vndHint", quantity: "document.quantityHint" } as const;

/**
 * Opens a dossier file in a dialog: PDFs and images render in place, anything else offers a download.
 * Beside the file, the document's fields: AI can draft them, a person checks and confirms.
 */
export function PreviewDialog({
  base,
  doc,
  item,
  canExtract,
  canConfirm,
}: {
  base: string;
  doc: DossierDocument;
  item: DossierItem;
  canExtract: boolean;
  canConfirm: boolean;
}) {
  const t = useT();
  // Focus would otherwise start inside the PDF frame, where Escape no longer closes the dialog.
  const popup = useRef<HTMLDivElement>(null);
  const url = `/download${base}/documents/${doc.id}/file`;
  const kind = doc.mimeType === "application/pdf" ? "pdf" : /^image\/(png|jpeg|gif|webp)$/.test(doc.mimeType) ? "image" : null;
  // Word and Excel cannot be previewed, but the parser reads them.
  const readable = kind !== null || /\.(docx|xlsx)$/i.test(doc.fileName);
  return (
    <Dialog>
      <DialogTrigger
        render={<button type="button" className="flex min-h-7 min-w-0 items-center gap-1.5 text-left font-medium underline-offset-4 wrap-anywhere hover:underline" />}
      >
        <FileTextIcon aria-hidden className="size-4 shrink-0 text-muted-foreground" />
        {doc.fileName}
      </DialogTrigger>
      <DialogContent ref={popup} initialFocus={popup} className="flex h-[90dvh] flex-col overflow-hidden sm:max-w-6xl">
        <DialogHeader>
          <DialogTitle className="pr-8 wrap-anywhere">{doc.fileName}</DialogTitle>
        </DialogHeader>
        <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto lg:flex-row lg:overflow-hidden">
          <div className="min-h-[50dvh] flex-1 overflow-auto lg:min-h-0 rounded-lg border bg-muted/30">
            {kind === "pdf" && <iframe src={`${url}?inline=1`} title={doc.fileName} className="size-full" />}
            {kind === "image" && (
              // eslint-disable-next-line @next/next/no-img-element -- auth-protected file, next/image cannot fetch it
              <img src={`${url}?inline=1`} alt={doc.fileName} className="mx-auto max-h-full object-contain" />
            )}
            {!kind && <p className="p-10 text-center text-muted-foreground">{t("document.noPreview")}</p>}
          </div>
          {item.fields.length > 0 && (
            <ReviewPanel base={base} doc={doc} item={item} canExtract={canExtract && readable} canConfirm={canConfirm} />
          )}
        </div>
        <DialogFooter>
          <a href={url} className={buttonVariants({ variant: "outline" })}>
            <DownloadIcon aria-hidden />
            {t("document.download")}
          </a>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ReviewPanel({
  base,
  doc,
  item,
  canExtract,
  canConfirm,
}: {
  base: string;
  doc: DossierDocument;
  item: DossierItem;
  canExtract: boolean;
  canConfirm: boolean;
}) {
  const t = useT();
  const { fields } = item;
  const [findings, setFindings] = useState<Finding[]>();
  // Only what the user typed is kept here, so a draft that arrives in the background fills the rest and overwrites nothing.
  const [edits, setEdits] = useState<Record<string, string>>({});
  const [rereading, setRereading] = useState(false);
  const active = processingActive(doc);
  // Confirmed values come first, until the user asks AI to read again and it has.
  const showDraft = !doc.metadata || (rereading && !active && doc.processing !== "FAILED");
  const readLabel = doc.extracted ? "document.aiReread" : "document.aiRead";
  const source = showDraft ? doc.extracted : doc.metadata;
  const values = Object.fromEntries(fields.map((f) => [f.key, edits[f.key] ?? source?.[f.key] ?? ""]));
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const [projectId, contractId] = ids(base);

  return (
    <form
      className="flex w-full shrink-0 flex-col gap-3 p-1 lg:w-80 lg:overflow-auto"
      onSubmit={(e) => {
        e.preventDefault();
        startTransition(async () => {
          const result = await confirmDocument(projectId, contractId, doc.id, values);
          setError(result.error);
          if (!result.error) {
            setRereading(false);
            toast.success(t("document.detailsConfirmed"));
          }
        });
      }}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="font-medium">{t("document.details")}</span>
        {doc.status === "CONFIRMED" ? <Badge variant="success">{t("document.confirmed")}</Badge> : <Badge variant="outline">{t("document.notConfirmed")}</Badge>}
      </div>
      <ProcessingBadge doc={doc} />
      {doc.processingNotes.length > 0 && (
        <ul className="grid list-disc gap-1 rounded-md bg-warning/10 p-2 pl-6 text-xs text-warning">
          {doc.processingNotes.map((note) => (
            <li key={note}>{t.known(note)}</li>
          ))}
        </ul>
      )}
      {canExtract && (
        <Button
          type="button"
          variant="outline"
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              const result = await extractDocument(projectId, contractId, doc.id);
              setError(result.error);
              if (result.error) return;
              setEdits({});
              setRereading(true);
              toast.success(t("document.aiReadQueued"));
            })
          }
        >
          {pending ? <Loader2Icon className="animate-spin" /> : <ScanSearchIcon />}
          {pending ? t("common.processing") : t(doc.processing === "FAILED" ? "document.aiRetry" : readLabel)}
        </Button>
      )}
      {canExtract && item.skill && (
        <Button
          type="button"
          variant="outline"
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              const result = await reviewDocument(projectId, contractId, doc.id);
              setError(result.error);
              setFindings(result.findings);
            })
          }
        >
          {pending ? <Loader2Icon className="animate-spin" /> : <ClipboardCheckIcon />}
          {pending ? t("common.processing") : t("document.aiCheck")}
        </Button>
      )}
      {findings && (
        <section className="grid gap-2" aria-live="polite">
          <p className="text-xs text-muted-foreground">{t("document.aiCheckNote", { skill: item.skill ?? "" })}</p>
          {findings.length === 0 ? <SuccessNote>{t("document.aiCheckClean")}</SuccessNote> : <FindingList findings={findings} items={[item]} />}
        </section>
      )}
      {showDraft && doc.extracted && (
        <p className="rounded-md bg-warning/10 p-2 text-xs text-warning">
          {t("document.aiDraftNote")}
        </p>
      )}
      {fields.map((f) => {
        const hint = FIELD_HINT[f.type];
        return (
          <Field key={f.key} label={f.label} required={f.required} hint={hint ? t(hint) : undefined}>
            <Input
              type={f.type === "date" ? "date" : "text"}
              inputMode={f.type === "vnd" || f.type === "quantity" ? "decimal" : undefined}
              value={values[f.key] ?? ""}
              readOnly={!canConfirm}
              onChange={(e) => setEdits((v) => ({ ...v, [f.key]: e.target.value }))}
            />
          </Field>
        );
      })}
      {error && <ErrorNote>{error}</ErrorNote>}
      {canConfirm && (
        <Button type="submit" disabled={pending}>
          {doc.status === "CONFIRMED" ? t("common.saveChanges") : t("document.confirmDetails")}
        </Button>
      )}
    </form>
  );
}
