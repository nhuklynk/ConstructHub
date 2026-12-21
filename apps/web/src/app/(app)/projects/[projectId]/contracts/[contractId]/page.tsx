import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { api } from "@/lib/api";
import { contractTypeLabel, formatDate, formatRate, formatVnd } from "@/lib/format";
import type { Contract, Dossier, ProjectDetail, User } from "@/lib/types";
import { AddTermsDialog } from "./add-terms-dialog";
import { DossierSection } from "./dossier";

export default async function ContractPage({
  params,
  searchParams,
}: {
  params: Promise<{ projectId: string; contractId: string }>;
  searchParams: Promise<{ upload?: string }>;
}) {
  const { projectId, contractId } = await params;
  const uploadFailed = (await searchParams).upload === "failed";
  const base = `/projects/${projectId}/contracts/${contractId}`;
  const [me, project, contract, dossier] = await Promise.all([
    api<User>("/auth/me"),
    api<ProjectDetail>(`/projects/${projectId}`),
    api<Contract>(base),
    api<Dossier>(`${base}/dossier`),
  ]);
  // UI hints only; the API enforces the same rules (spec section 4).
  const canManage = me.isAdmin || project.myRole === "MANAGER";
  const canUpload = me.isAdmin || (project.myRole !== null && project.myRole !== "VIEWER");
  const canRemove = canManage || project.myRole === "DOCUMENT_CONTROLLER";
  const terms = contract.terms ?? [];

  return (
    <div className="grid gap-6">
      <div>
        <p className="text-sm text-muted-foreground">
          <Link href="/projects" className="hover:underline">Dự án</Link> /{" "}
          <Link href={`/projects/${projectId}`} className="hover:underline">{project.code}</Link> / Hợp đồng
        </p>
        <h1 className="text-2xl font-semibold">Hợp đồng số {contract.number}</h1>
        {contract.title && <p className="text-muted-foreground">{contract.title}</p>}
      </div>

      {uploadFailed && (
        <p className="rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive">
          Đã tạo hợp đồng nhưng chưa tải được file. Hãy tải file hợp đồng lên lại ở mục tương ứng bên dưới.
        </p>
      )}

      <DossierSection dossier={dossier} base={base} canUpload={canUpload} canRemove={canRemove} />

      <Card>
        <CardHeader>
          <CardTitle>Thông tin hợp đồng</CardTitle>
        </CardHeader>
        <CardContent>
          <dl className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm md:grid-cols-4">
            <Info label="Ngày ký" value={formatDate(contract.signedDate)} />
            <Info label="Loại hợp đồng" value={contract.type ? contractTypeLabel[contract.type] : "—"} />
            <Info label="Thời hạn" value={`${formatDate(contract.startDate)} – ${formatDate(contract.endDate)}`} />
            <Info label="Thuế GTGT" value={formatRate(contract.vatRate)} />
            <Info label="Giá trị trước thuế" value={formatVnd(contract.valueExclVat)} />
          </dl>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>Điều khoản thanh toán</CardTitle>
            <p className="mt-1 text-sm text-muted-foreground">
              Mỗi phụ lục thay đổi điều khoản tạo một dòng mới có ngày hiệu lực; dòng cũ giữ nguyên.
            </p>
          </div>
          {canManage && <AddTermsDialog projectId={projectId} contractId={contractId} />}
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Hiệu lực từ</TableHead>
                <TableHead className="text-right">Tạm ứng</TableHead>
                <TableHead className="text-right">Thu hồi mỗi đợt</TableHead>
                <TableHead className="text-right">Giữ lại</TableHead>
                <TableHead className="text-right">Số đợt dự kiến</TableHead>
                <TableHead>Ghi chú</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {terms.map((t) => (
                <TableRow key={t.id}>
                  <TableCell>{formatDate(t.effectiveFrom)}</TableCell>
                  <TableCell className="text-right tabular-nums">{formatRate(t.advanceRate)}</TableCell>
                  <TableCell className="text-right tabular-nums">{formatRate(t.recoveryRate)}</TableCell>
                  <TableCell className="text-right tabular-nums">{formatRate(t.retentionRate)}</TableCell>
                  <TableCell className="text-right tabular-nums">{t.plannedPeriods ?? "—"}</TableCell>
                  <TableCell className="text-muted-foreground">{t.note ?? ""}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="tabular-nums">{value}</dd>
    </div>
  );
}
