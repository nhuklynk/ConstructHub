import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { Dossier, DossierItem } from "@/lib/types";
import { PreviewDialog, RemoveDocumentButton, UploadButton } from "./dossier-controls";

const milestoneTitle = { PAYMENT: "Hồ sơ phục vụ thanh toán", SETTLEMENT: "Hồ sơ bổ sung khi quyết toán" } as const;

/** The settlement dossier: each checklist item, its status and the files filed under it. */
export function DossierSection({
  dossier,
  base,
  canUpload,
  canRemove,
}: {
  dossier: Dossier;
  /** "/projects/:id/contracts/:id" */
  base: string;
  canUpload: boolean;
  canRemove: boolean;
}) {
  const required = dossier.items.filter((i) => i.requirement === "REQUIRED");
  const done = required.filter((i) => i.documents.length > 0).length;
  const files = dossier.items.reduce((n, i) => n + i.documents.length, 0);

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-4">
        <div>
          <CardTitle>Bộ hồ sơ quyết toán</CardTitle>
          <p className="mt-1 text-sm text-muted-foreground">
            Đã có {done}/{required.length} mục bắt buộc · {files} file · Danh mục theo checklist {dossier.template.code} v
            {dossier.template.version}
          </p>
        </div>
        <a href={`/download${base}/dossier.zip`} className={buttonVariants({ variant: "outline" })}>
          Tải cả bộ (.zip)
        </a>
      </CardHeader>
      <CardContent className="grid gap-6">
        {(["PAYMENT", "SETTLEMENT"] as const).map((milestone) => (
          <section key={milestone} className="grid gap-2">
            <h3 className="text-sm font-semibold text-muted-foreground">{milestoneTitle[milestone]}</h3>
            <ul className="divide-y rounded-lg border">
              {dossier.items
                .filter((i) => i.requiredAt === milestone)
                .map((item) => (
                  <Item key={item.code} item={item} base={base} canUpload={canUpload} canRemove={canRemove} />
                ))}
            </ul>
          </section>
        ))}
      </CardContent>
    </Card>
  );
}

function Item({ item, base, canUpload, canRemove }: { item: DossierItem; base: string; canUpload: boolean; canRemove: boolean }) {
  return (
    <li className="grid gap-2 p-3">
      <div className="flex items-start gap-3">
        <span className="w-16 shrink-0 font-mono text-xs leading-6 text-muted-foreground">{item.code}</span>
        <div className="flex-1">
          <div className="font-medium">{item.name}</div>
        </div>
        <Status item={item} />
        {canUpload && <UploadButton base={base} itemCode={item.code} />}
      </div>
      {item.documents.length > 0 && (
        <ul className="ml-19 grid gap-1">
          {item.documents.map((doc) => (
            <li key={doc.id} className="flex items-center gap-2 text-sm">
              <PreviewDialog base={base} doc={doc} fields={item.fields} canExtract={canUpload} canConfirm={canRemove} />
              {doc.status === "CONFIRMED" && <Badge variant="secondary">Đã xác nhận</Badge>}
              <span className="text-xs text-muted-foreground">{formatSize(doc.size)}</span>
              {canRemove && <RemoveDocumentButton base={base} documentId={doc.id} fileName={doc.fileName} />}
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}

function Status({ item }: { item: DossierItem }) {
  if (item.documents.length > 0) return <Badge className="bg-emerald-600 text-white">Đã có</Badge>;
  if (item.requirement === "REQUIRED") return <Badge variant="destructive">Thiếu</Badge>;
  return <Badge variant="outline">Tùy điều kiện</Badge>;
}

function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1).replace(".", ",")} MB`;
}
