import { FileTextIcon } from "lucide-react";
import Link from "next/link";
import { EmptyState, Info, PageHeader } from "@/components/page";
import { Badge } from "@/components/ui/badge";
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { api } from "@/services/api";
import { contractTypeLabel, structureTypeLabel, workTypeLabel } from "@/constants/labels";
import { formatDate, formatPeriod, formatRate, formatVnd } from "@/lib/format";
import type { Account, Contract, Me, ProjectDetail } from "@/types";
import { AddMemberDialog, CreateContractDialog, RemoveMemberButton } from "@/components/projects/dialogs";
import { getT } from "@/lib/i18n/server";

export default async function ProjectPage({ params }: { params: Promise<{ projectId: string }> }) {
  const t = await getT();
  const { projectId } = await params;
  const [me, project, contracts] = await Promise.all([
    api<Me>("/auth/me"),
    api<ProjectDetail>(`/projects/${projectId}`),
    api<Contract[]>(`/projects/${projectId}/contracts`),
  ]);
  // UI hint only; the API enforces the same rule.
  const canManageMembers = me.permissions.includes("MEMBER_MANAGE");
  const canEditContracts = me.permissions.includes("CONTRACT_EDIT");
  const users = canManageMembers ? await api<Account[]>("/users") : [];
  const nonMembers = users.filter((u) => !project.members.some((m) => m.user.id === u.id));

  return (
    <div className="grid gap-6">
      <PageHeader crumbs={[{ label: t("nav.projects"), href: "/projects" }, { label: project.code }]} title={project.name} />

      <div className="grid items-start gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader>
            <CardTitle>{t("project.details")}</CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2 text-sm">
              <Info label={t("project.structureType")} value={t(structureTypeLabel[project.structureType])} />
              <Info label={t("project.workType")} value={t(workTypeLabel[project.workType])} />
              <Info label={t("project.fundingSource")} value={project.fundingSource} />
              <Info label={t("project.location")} value={project.location} />
              <Info label={t("project.route")} value={project.route} />
              <Info label={t("project.schedule")} value={formatPeriod(project.startDate, project.endDate)} />
            </dl>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t("member.title")}</CardTitle>
            {canManageMembers && (
              <CardAction>
                <AddMemberDialog projectId={projectId} users={nonMembers} />
              </CardAction>
            )}
          </CardHeader>
          <CardContent className="grid gap-2">
            {project.members.length === 0 && <p className="text-sm text-muted-foreground">{t("member.empty")}</p>}
            {project.members.map((m) => (
              <div key={m.user.id} className="flex items-center justify-between gap-2 text-sm">
                <div className="min-w-0">
                  <div className="font-medium wrap-anywhere">{m.user.name}</div>
                  <div className="text-xs text-muted-foreground">{m.user.isAdmin ? t("user.administrator") : t.known(m.user.role.name)}</div>
                </div>
                {canManageMembers && <RemoveMemberButton projectId={projectId} userId={m.user.id} name={m.user.name} />}
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{t("project.contracts")}</CardTitle>
          {canEditContracts && (
            <CardAction>
              <CreateContractDialog projectId={projectId} />
            </CardAction>
          )}
        </CardHeader>
        <CardContent className="px-0">
          {contracts.length === 0 ? (
            <EmptyState icon={FileTextIcon} title={t("contract.empty")}>
              {canEditContracts ? t("contract.emptyEditorHint") : t("contract.emptyViewerHint")}
            </EmptyState>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("contract.number")}</TableHead>
                  <TableHead>{t("contract.name")}</TableHead>
                  <TableHead>{t("contract.signedOn")}</TableHead>
                  <TableHead>{t("project.type")}</TableHead>
                  <TableHead className="text-right">{t("contract.valueBeforeTax")}</TableHead>
                  <TableHead className="text-right">VAT</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {contracts.map((c) => (
                  <TableRow key={c.id} className="relative">
                    <TableCell>
                      <Link href={`/projects/${projectId}/contracts/${c.id}`} className="font-medium hover:underline after:absolute after:inset-0">
                        {c.number}
                      </Link>
                    </TableCell>
                    <TableCell className="min-w-48 whitespace-normal">{c.title ?? ""}</TableCell>
                    <TableCell>{formatDate(c.signedDate)}</TableCell>
                    <TableCell>
                      {c.type && <Badge variant="outline">{t(contractTypeLabel[c.type])}</Badge>}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{formatVnd(c.valueExclVat, t.locale)}</TableCell>
                    <TableCell className="text-right tabular-nums">{formatRate(c.vatRate, t.locale)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
