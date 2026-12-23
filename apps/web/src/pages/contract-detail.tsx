import { ErrorNote, Info, PageHeader } from "@/components/page";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { api } from "@/services/api";
import { contractTypeLabel } from "@/constants/labels";
import { formatDate, formatPeriod, formatRate, formatVnd } from "@/lib/format";
import type { Contract, Dossier, Finding, Me, Permission, ProjectDetail } from "@/types";
import { AddTermsDialog } from "@/components/contracts/add-terms-dialog";
import { DossierSection } from "@/components/contracts/dossier";
import { ValidationCard } from "@/components/contracts/validation";
import { getT } from "@/lib/i18n/server";

export default async function ContractPage({
  params,
  searchParams,
}: {
  params: Promise<{ projectId: string; contractId: string }>;
  searchParams: Promise<{ upload?: string }>;
}) {
  const t = await getT();
  const { projectId, contractId } = await params;
  const uploadFailed = (await searchParams).upload === "failed";
  const base = `/projects/${projectId}/contracts/${contractId}`;
  const [me, project, contract, dossier, validation] = await Promise.all([
    api<Me>("/auth/me"),
    api<ProjectDetail>(`/projects/${projectId}`),
    api<Contract>(base),
    api<Dossier>(`${base}/dossier`),
    api<{ findings: Finding[] }>(`${base}/dossier/validation`),
  ]);
  // UI hints only; the API enforces the same rules.
  const can = (permission: Permission) => me.permissions.includes(permission);
  const canUpload = can("DOCUMENT_UPLOAD");
  const terms = contract.terms ?? [];

  return (
    <div className="grid gap-6">
      <PageHeader
        crumbs={[{ label: t("nav.projects"), href: "/projects" }, { label: project.code, href: `/projects/${projectId}` }, { label: t("project.contracts") }]}
        title={t("contract.heading", { number: contract.number })}
        description={contract.title}
      />

      {uploadFailed && (
        <ErrorNote>{t("contract.uploadFailed")}</ErrorNote>
      )}

      <Card>
        <CardHeader>
          <CardTitle>{t("contract.details")}</CardTitle>
        </CardHeader>
        <CardContent>
          <dl className="grid grid-cols-2 gap-x-6 gap-y-4 md:grid-cols-3 xl:grid-cols-5">
            <Info label={t("contract.signedOn")} value={formatDate(contract.signedDate)} />
            <Info label={t("contract.type")} value={contract.type ? t(contractTypeLabel[contract.type]) : "—"} />
            <Info label={t("contract.term")} value={formatPeriod(contract.startDate, contract.endDate)} />
            <Info label={t("contract.vat")} value={formatRate(contract.vatRate, t.locale)} />
            <Info label={t("contract.valueBeforeTax")} value={formatVnd(contract.valueExclVat, t.locale)} />
          </dl>
        </CardContent>
      </Card>

      <ValidationCard base={base} dossier={dossier} findings={validation.findings} canReview={canUpload} />

      <DossierSection dossier={dossier} base={base} canUpload={canUpload} canConfirm={can("DOCUMENT_CONFIRM")} canRemove={can("DOCUMENT_REMOVE")} />

      <Card>
        <CardHeader>
          <CardTitle>{t("terms.title")}</CardTitle>
          <CardDescription>{t("terms.description")}</CardDescription>
          {can("CONTRACT_EDIT") && (
            <CardAction>
              <AddTermsDialog projectId={projectId} contractId={contractId} />
            </CardAction>
          )}
        </CardHeader>
        <CardContent className="px-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("terms.effectiveFrom")}</TableHead>
                <TableHead className="text-right">{t("terms.advance")}</TableHead>
                <TableHead className="text-right">{t("terms.recovery")}</TableHead>
                <TableHead className="text-right">{t("terms.retention")}</TableHead>
                <TableHead className="text-right">{t("terms.plannedPayments")}</TableHead>
                <TableHead>{t("terms.note")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {terms.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="py-6 text-center text-muted-foreground">
                    {t("terms.empty")}
                  </TableCell>
                </TableRow>
              )}
              {terms.map((term) => (
                <TableRow key={term.id}>
                  <TableCell>{formatDate(term.effectiveFrom)}</TableCell>
                  <TableCell className="text-right tabular-nums">{formatRate(term.advanceRate, t.locale)}</TableCell>
                  <TableCell className="text-right tabular-nums">{formatRate(term.recoveryRate, t.locale)}</TableCell>
                  <TableCell className="text-right tabular-nums">{formatRate(term.retentionRate, t.locale)}</TableCell>
                  <TableCell className="text-right tabular-nums">{term.plannedPeriods ?? "—"}</TableCell>
                  <TableCell className="text-muted-foreground">{term.note ?? ""}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
