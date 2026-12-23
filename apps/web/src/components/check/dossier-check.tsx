"use client";

import { CalendarClockIcon, FileTextIcon, FolderCheckIcon, Loader2Icon, PlusIcon, ReceiptTextIcon, ScanSearchIcon, StampIcon, XIcon } from "lucide-react";
import { useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { type Check, CheckList, FileDropzone } from "@/components/file-dropzone";
import { FindingCounts, FindingList } from "@/components/findings";
import { ErrorNote, SuccessNote } from "@/components/page";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { Assessment, Sandbox } from "@/types";
import { assessFiles } from "@/services/actions";
import { formatSize } from "@/lib/format";
import { useT } from "@/hooks/use-t";

const MAX_FILES = 20;
const MB = 1024 * 1024;
// By extension: browsers give Office files no type on a machine without Office. The API checks again.
const EXTENSIONS = [".pdf", ".docx", ".xlsx", ".png", ".jpg", ".jpeg", ".gif", ".webp"];

const CHECKS: Check[] = [
  { icon: FolderCheckIcon, title: "check.completeness", text: "check.completenessText" },
  { icon: CalendarClockIcon, title: "check.chronology", text: "check.chronologyText" },
  { icon: ReceiptTextIcon, title: "check.figures", text: "check.figuresText" },
  { icon: StampIcon, title: "check.variations", text: "check.variationsText" },
];

/** Upload a dossier's files and see what AI finds right and wrong against the rules. */
export function DossierCheck({ sandbox }: { sandbox: Sandbox }) {
  const t = useT();
  const [files, setFiles] = useState<File[]>([]);
  const [result, setResult] = useState<Assessment | null>(null);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const input = useRef<HTMLInputElement>(null);
  const itemName = (code?: string | null) => sandbox.items.find((i) => i.code === code)?.name;

  const change = (next: File[]) => {
    setFiles(next);
    setError(undefined);
    setResult(null); // it no longer describes the chosen files
  };
  const add = (chosen: File[]) => {
    if (!chosen.every((f) => EXTENSIONS.some((ext) => f.name.toLowerCase().endsWith(ext))))
      return void toast.error(t("check.wrongType"));
    const next = [...files, ...chosen];
    if (next.length > MAX_FILES) return void toast.error(t("check.tooMany", { n: MAX_FILES }));
    if (next.some((f) => f.size > 20 * MB)) return void toast.error(t("check.fileTooLarge"));
    // The server action accepts 100 MB including multipart overhead.
    if (next.reduce((sum, f) => sum + f.size, 0) > 95 * MB) return void toast.error(t("check.totalTooLarge"));
    change(next);
  };
  const assess = () => {
    setError(undefined);
    setResult(null);
    startTransition(async () => {
      const form = new FormData();
      for (const file of files) form.append("files", file, file.name);
      const r = await assessFiles(form);
      if (r.error || !r.assessment) return setError(r.error ?? t("check.failed"));
      setResult(r.assessment);
    });
  };

  return (
    <div className="grid gap-6" aria-live="polite">
      <input
        ref={input}
        type="file"
        multiple
        hidden
        accept={EXTENSIONS.join(",")}
        aria-label={t("check.chooseFiles")}
        onChange={(e) => {
          add([...(e.target.files ?? [])]);
          e.target.value = "";
        }}
      />
      {files.length === 0 ? (
        <FileDropzone
          title={t("check.drop")}
          hint={t("check.dropHint", { n: MAX_FILES })}
          onOpen={() => input.current?.click()}
          onFiles={add}
        />
      ) : (
        <Card>
          <CardContent className="grid gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <div className="min-w-40 flex-1">
                <p className="font-medium">{t("check.fileCount", { n: files.length })}</p>
                <p className="text-xs text-muted-foreground">{formatSize(files.reduce((sum, f) => sum + f.size, 0), t.locale)}</p>
              </div>
              <Button variant="outline" size="lg" disabled={pending} onClick={() => input.current?.click()}>
                <PlusIcon />
                {t("check.addFiles")}
              </Button>
              <Button size="lg" disabled={pending} onClick={assess}>
                {pending ? <Loader2Icon className="animate-spin" /> : <ScanSearchIcon />}
                {pending ? t("check.assessing") : result ? t("check.assessAgain") : t("check.assess")}
              </Button>
            </div>
            {error && <ErrorNote>{error}</ErrorNote>}
            {pending && (
              <p className="rounded-lg bg-muted/60 p-3 text-sm text-muted-foreground">
                {t("check.assessingHint")}
              </p>
            )}
            <ul className="divide-y rounded-lg border">
              {files.map((f, i) => {
                const read = result?.files[i];
                const fields = sandbox.items.find((it) => it.code === read?.itemCode)?.fields ?? [];
                return (
                  <li key={i} className="grid gap-1 p-3 text-sm">
                    <div className="flex items-center gap-3">
                      <FileTextIcon className="size-4 shrink-0 text-muted-foreground" />
                      <span className="min-w-0 flex-1 truncate" title={f.name}>{f.name}</span>
                      <span className="text-xs text-muted-foreground">{formatSize(f.size, t.locale)}</span>
                      <Button
                        size="icon-sm"
                        variant="ghost"
                        disabled={pending}
                        aria-label={t("common.discardName", { name: f.name })}
                        onClick={() => change(files.filter((_, n) => n !== i))}
                      >
                        <XIcon />
                      </Button>
                    </div>
                    {read &&
                      (read.error ? (
                        <p className="ml-7 text-xs text-destructive">{t("check.readError", { error: t.known(read.error) })}</p>
                      ) : !read.itemCode ? (
                        <p className="ml-7 text-xs text-destructive">{t("check.noItem")}</p>
                      ) : (
                        <details className="ml-7 text-xs text-muted-foreground">
                          <summary className="cursor-pointer">
                            {read.itemCode} · {itemName(read.itemCode)}
                            {read.skill && ` · ${t("check.criteria", { skill: read.skill })}`}
                          </summary>
                          <dl className="mt-1 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
                            {fields.map((field) => (
                              <div key={field.key} className="contents">
                                <dt>{field.label}</dt>
                                <dd className="text-foreground">
                                  {read.values[field.key] ?? t("check.unreadable")}
                                  {read.sources[field.key] && <span className="text-muted-foreground"> · {read.sources[field.key]}</span>}
                                </dd>
                              </div>
                            ))}
                          </dl>
                        </details>
                      ))}
                  </li>
                );
              })}
            </ul>
          </CardContent>
        </Card>
      )}

      {!result && <CheckList checks={CHECKS} />}

      {result && (
        <Card>
          <CardHeader>
            <CardTitle>{t("check.result")}</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4">
            <div className="flex flex-wrap gap-2">
              <FindingCounts findings={result.findings} />
              {result.passed.length > 0 && (
                <Badge variant="success" className="h-7 px-3 text-sm">{t("check.passedCount", { n: result.passed.length })}</Badge>
              )}
            </div>
            <section className="grid gap-2">
              <h3 className="text-sm font-semibold">{t("check.wrong")} ({result.findings.length})</h3>
              {result.findings.length === 0 ? (
                <SuccessNote>{t("check.clean")}</SuccessNote>
              ) : (
                <FindingList findings={result.findings} items={sandbox.items} />
              )}
            </section>
            {result.passed.length > 0 && (
              <section className="grid gap-2">
                <h3 className="text-sm font-semibold">{t("check.correct")} ({result.passed.length})</h3>
                <ul className="grid gap-2">
                  {result.passed.map((p, i) => (
                    <li key={i} className="grid gap-1 rounded-lg border border-l-4 border-l-success bg-card p-3 text-sm">
                      {p.itemCode && (
                        <span className="text-xs text-muted-foreground">
                          {p.itemCode} · {itemName(p.itemCode)}
                        </span>
                      )}
                      <p>{p.message}</p>
                      {p.basis && <p className="text-xs text-muted-foreground">{t("check.basis", { basis: p.basis })}</p>}
                    </li>
                  ))}
                </ul>
              </section>
            )}
            <p className="text-xs text-muted-foreground">{t("check.note")}</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
