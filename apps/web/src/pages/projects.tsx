import { FolderKanbanIcon } from "lucide-react";
import Link from "next/link";
import { EmptyState, PageHeader } from "@/components/page";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { api } from "@/services/api";
import { structureTypeLabel, workTypeLabel } from "@/constants/labels";
import { formatPeriod } from "@/lib/format";
import type { Account, Me, ProjectListItem } from "@/types";
import { CreateProjectDialog } from "@/components/projects/create-project-dialog";
import { RemoveProjectButton } from "@/components/projects/remove-project-button";
import { getT } from "@/lib/i18n/server";

export default async function ProjectsPage() {
  const t = await getT();
  const [me, projects] = await Promise.all([api<Me>("/auth/me"), api<ProjectListItem[]>("/projects")]);
  const users = me.isAdmin ? await api<Account[]>("/users") : [];

  return (
    <div className="grid gap-6">
      <PageHeader title={t("nav.projects")} description={me.isAdmin ? t("project.allDescription") : t("project.mineDescription")}>
        {me.isAdmin && <CreateProjectDialog users={users} />}
      </PageHeader>

      <Card className="py-0">
        {projects.length === 0 ? (
          <EmptyState icon={FolderKanbanIcon} title={t("project.empty")}>
            {me.isAdmin ? t("project.emptyAdminHint") : t("project.emptyMemberHint")}
          </EmptyState>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("project.code")}</TableHead>
                <TableHead>{t("project.name")}</TableHead>
                <TableHead>{t("project.type")}</TableHead>
                <TableHead>{t("project.schedule")}</TableHead>
                <TableHead className="text-right">{t("project.contracts")}</TableHead>
                <TableHead><span className="sr-only">{t("common.actions")}</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {projects.map((p) => (
                <TableRow key={p.id} className="relative">
                  <TableCell className="font-mono text-xs">{p.code}</TableCell>
                  <TableCell className="min-w-56 whitespace-normal">
                    <Link href={`/projects/${p.id}`} className="font-medium hover:underline after:absolute after:inset-0">
                      {p.name}
                    </Link>
                  </TableCell>
                  <TableCell>
                    {t(structureTypeLabel[p.structureType])} · {t(workTypeLabel[p.workType])}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {formatPeriod(p.startDate, p.endDate)}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{p.contractCount}</TableCell>
                  <TableCell className="text-right">
                    {/* UI hint only; the API enforces the same rule. */}
                    {me.permissions.includes("PROJECT_DELETE") && <RemoveProjectButton projectId={p.id} name={p.name} />}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>
    </div>
  );
}
