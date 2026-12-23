import { CheckIcon, CircleAlertIcon, DownloadIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { Dossier, DossierItem } from "@/types";
import { AutoRefresh } from "./auto-refresh";
import { ProcessingBadge } from "./processing";
import { PreviewDialog, RemoveDocumentButton, UploadButton } from "./dossier-controls";
import { formatSize } from "@/lib/format";
import { getT } from "@/lib/i18n/server";

const milestoneTitle = { PAYMENT: "dossier.paymentGroup", SETTLEMENT: "dossier.settlementGroup" } as const;

/** The settlement dossier: each checklist item, its status and the files filed under it. */
export async function DossierSection({
  dossier,
  base,
  canUpload,
  canConfirm,
  canRemove,
}: {
  dossier: Dossier;
  /** "/projects/:id/contracts/:id" */
  base: string;
  canUpload: boolean;
  canConfirm: boolean;
  canRemove: boolean;
}) {
  const t = await getT();
  const required = dossier.items.filter((i) => i.requirement === "REQUIRED");
  const done = required.filter((i) => i.documents.length > 0).length;
  const files = dossier.items.reduce((n, i) => n + i.documents.length, 0);

  const active = dossier.items.some(
    (i) => i.uploads.some((u) => u.status === "ACCEPTED") || i.documents.some((d) => d.processing === "NOT_STARTED" || d.processing === "PROCESSING"),
  );

  return (
    <Card>
      {active && <AutoRefresh />}
      <CardHeader>
        <CardTitle>{t("dossier.title")}</CardTitle>
        <CardDescription>
          {t("dossier.summary", { n: files, checklist: `${dossier.template.code} v${dossier.template.version}` })}
        </CardDescription>
        <CardAction>
          <a href={`/download${base}/dossier.zip`} className={buttonVariants({ variant: "outline" })}>
            <DownloadIcon aria-hidden />
            {t("dossier.downloadAll")}
          </a>
        </CardAction>
      </CardHeader>
      <CardContent className="grid gap-6">
        <label className="grid gap-2 text-sm font-medium">
          {t("dossier.progress", { done, total: required.length })}
          <progress
            value={done}
            max={required.length || 1}
            className="h-2 w-full appearance-none overflow-hidden rounded-full bg-muted [&::-moz-progress-bar]:bg-success [&::-webkit-progress-bar]:bg-muted [&::-webkit-progress-value]:bg-success"
          />
        </label>
        {(["PAYMENT", "SETTLEMENT"] as const).map((milestone) => (
          <section key={milestone} className="grid gap-2">
            <h3 className="text-sm font-semibold">{t(milestoneTitle[milestone])}</h3>
            <ul className="divide-y rounded-lg border">
              {dossier.items
                .filter((i) => i.requiredAt === milestone)
                .map((item) => (
                  <Item key={item.code} item={item} base={base} canUpload={canUpload} canConfirm={canConfirm} canRemove={canRemove} />
                ))}
            </ul>
          </section>
        ))}
      </CardContent>
    </Card>
  );
}

async function Item({ item, base, canUpload, canConfirm, canRemove }: { item: DossierItem; base: string; canUpload: boolean; canConfirm: boolean; canRemove: boolean }) {
  const t = await getT();
  return (
    <li className="grid gap-2 p-3">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 sm:flex-nowrap">
        <span className="w-full shrink-0 font-mono text-xs text-muted-foreground sm:w-16">{item.code}</span>
        <div className="w-full min-w-0 font-medium sm:flex-1">{item.name}</div>
        <Status item={item} />
        {canUpload && <UploadButton base={base} itemCode={item.code} />}
      </div>
      {item.documents.length > 0 && (
        <ul className="grid gap-1 sm:ml-19">
          {item.documents.map((doc) => (
            <li key={doc.id} className="flex flex-wrap items-center gap-2 text-sm">
              <PreviewDialog base={base} doc={doc} item={item} canExtract={canUpload} canConfirm={canConfirm} />
              {doc.status === "CONFIRMED" && <Badge variant="success">{t("document.confirmed")}</Badge>}
              <ProcessingBadge doc={doc} />
              <span className="text-xs text-muted-foreground">{formatSize(doc.size, t.locale)}</span>
              {canRemove && <RemoveDocumentButton base={base} documentId={doc.id} fileName={doc.fileName} />}
            </li>
          ))}
        </ul>
      )}
      {item.uploads.length > 0 && (
        <ul className="grid gap-1 text-sm text-muted-foreground sm:ml-19">
          {item.uploads.map((upload) => (
            <li key={upload.id} className="flex flex-wrap items-center gap-2 wrap-anywhere">
              {upload.fileName}
              {upload.status === "FAILED" ? (
                <Badge variant="destructive">{t("document.uploadNotReceived")}</Badge>
              ) : (
                <Badge variant="outline">{t("document.uploadWaiting")}</Badge>
              )}
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}

async function Status({ item }: { item: DossierItem }) {
  const t = await getT();
  if (item.documents.length > 0) return (
      <Badge variant="success">
        <CheckIcon aria-hidden />
        {t("dossier.filed")}
      </Badge>
    );
  if (item.requirement === "REQUIRED") return (
      <Badge variant="destructive">
        <CircleAlertIcon aria-hidden />
        {t("dossier.missing")}
      </Badge>
    );
  return <Badge variant="outline">{t("dossier.conditional")}</Badge>;
}
