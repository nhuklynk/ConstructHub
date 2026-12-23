"use client";

import { FileTextIcon, Loader2Icon, MountainIcon, RulerIcon, ScanSearchIcon, StampIcon, XIcon } from "lucide-react";
import { useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { type Check, CheckList, FileDropzone, isReadable, READABLE_TYPES } from "@/components/file-dropzone";
import { FindingCounts, FindingList } from "@/components/findings";
import { ErrorNote, SuccessNote } from "@/components/page";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { Finding } from "@/types";
import { checkDrawing } from "@/services/actions";
import { formatSize } from "@/lib/format";
import { useT } from "@/hooks/use-t";

// Keep in step with CAD_TYPES in document-service's drawing.controller.ts.
const CAD_TYPES = [".dwg", ".dxf", ".dwt", ".dws", ".dwf", ".dwfx", ".bak", ".sv$", ".plt"];
const isCad = (file: File) => CAD_TYPES.some((ext) => file.name.toLowerCase().endsWith(ext));

const CHECKS: Check[] = [
  { icon: FileTextIcon, title: "drawing.titleBlock", text: "drawing.titleBlockText" },
  { icon: StampIcon, title: "drawing.stamps", text: "drawing.stampsText" },
  { icon: RulerIcon, title: "drawing.dimensions", text: "drawing.dimensionsText" },
  { icon: MountainIcon, title: "drawing.stations", text: "drawing.stationsText" },
];

/** Upload one drawing and see what AI finds wrong on it. */
export function DrawingCheck() {
  const t = useT();
  const [file, setFile] = useState<File | null>(null);
  const [findings, setFindings] = useState<Finding[] | null>(null);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const input = useRef<HTMLInputElement>(null);

  const choose = (chosen?: File) => {
    if (!chosen) return;
    if (!isReadable(chosen) && !isCad(chosen)) return void toast.error(t("drawing.wrongType"));
    if (chosen.size > 20 * 1024 * 1024) return void toast.error(t("drawing.tooLarge"));
    setFile(chosen);
    setError(undefined);
    setFindings(null); // it no longer describes the chosen file
  };
  const check = (drawing: File) => {
    setError(undefined);
    setFindings(null);
    startTransition(async () => {
      const form = new FormData();
      form.append("file", drawing, drawing.name);
      const r = await checkDrawing(form);
      if (r.error || !r.findings) return setError(r.error ?? t("drawing.failed"));
      setFindings(r.findings);
    });
  };

  return (
    <div className="grid gap-6" aria-live="polite">
      <input
        ref={input}
        type="file"
        hidden
        accept={[READABLE_TYPES, ...CAD_TYPES].join(",")}
        aria-label={t("drawing.chooseFile")}
        onChange={(e) => {
          choose(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      {!file ? (
        <FileDropzone
          title={t("drawing.drop")}
          hint={t("drawing.dropHint")}
          onOpen={() => input.current?.click()}
          onFiles={(files) => (files.length > 1 ? toast.error(t("drawing.onlyOne")) : choose(files[0]))}
        />
      ) : (
        <Card>
          <CardContent className="grid gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <span className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-muted">
                <FileTextIcon className="size-5" />
              </span>
              <div className="min-w-40 flex-1">
                <p className="truncate font-medium">{file.name}</p>
                <p className="text-xs text-muted-foreground">{formatSize(file.size, t.locale)}</p>
              </div>
              <Button variant="outline" size="lg" disabled={pending} onClick={() => input.current?.click()}>
                {t("drawing.changeFile")}
              </Button>
              <Button size="lg" disabled={pending} onClick={() => check(file)}>
                {pending ? <Loader2Icon className="animate-spin" /> : <ScanSearchIcon />}
                {pending ? t("drawing.checking") : findings ? t("drawing.checkAgain") : t("drawing.check")}
              </Button>
              <Button
                variant="ghost"
                size="icon-lg"
                disabled={pending}
                aria-label={t("common.discardName", { name: file.name })}
                onClick={() => {
                  setFile(null);
                  setError(undefined);
                  setFindings(null);
                }}
              >
                <XIcon />
              </Button>
            </div>
            {error && <ErrorNote>{error}</ErrorNote>}
            {pending && (
              <p className="rounded-lg bg-muted/60 p-3 text-sm text-muted-foreground">
                {t("drawing.checkingHint")}
              </p>
            )}
          </CardContent>
        </Card>
      )}

      {!findings && <CheckList checks={CHECKS} />}

      {findings && (
        <Card>
          <CardHeader>
            <CardTitle>{t("drawing.result")}</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4">
            {findings.length === 0 ? (
              <SuccessNote>{t("drawing.clean")}</SuccessNote>
            ) : (
              <>
                <div className="flex flex-wrap gap-2">
                  <FindingCounts findings={findings} />
                </div>
                <FindingList findings={findings} items={[]} />
              </>
            )}
            <p className="text-xs text-muted-foreground">
              {t("drawing.note")}
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
