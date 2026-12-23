import { FileSearchIcon, FolderCheckIcon, FolderKanbanIcon, LayersIcon, type LucideIcon, RulerIcon } from "lucide-react";
import Link from "next/link";
import { EmptyState, PageHeader } from "@/components/page";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { api } from "@/services/api";
import { structureTypeLabel } from "@/constants/labels";
import type { CheckSummary, ProjectListItem, StructureType, User } from "@/types";
import { DailyChart, DonutChart } from "@/components/dashboard/charts";
import { getT } from "@/lib/i18n/server";

export default async function DashboardPage() {
  const t = await getT();
  const [me, projects, checks] = await Promise.all([
    api<User>("/auth/me"),
    api<ProjectListItem[]>("/projects"),
    api<CheckSummary>("/checks/summary"),
  ]);
  const contracts = projects.reduce((sum, p) => sum + p.contractCount, 0);
  const checkedTypes = checks.types.filter((t) => t.count > 0).sort((a, b) => b.count - a.count);
  const structures = (Object.keys(structureTypeLabel) as StructureType[]).map((type) => ({
    label: t(structureTypeLabel[type]),
    value: projects.filter((p) => p.structureType === type).length,
  }));
  const most = checkedTypes[0]?.count ?? 1;

  return (
    <div className="grid gap-6">
      <PageHeader title={t("nav.dashboard")} description={me.isAdmin ? t("dashboard.adminDescription") : t("dashboard.memberDescription")}>
        <div className="flex flex-wrap gap-3">
          <Link href="/drawings" className={buttonVariants({ variant: "outline", size: "lg" })}>
            <RulerIcon />
            {t("nav.drawingCheck")}
          </Link>
          <Link href="/check" className={buttonVariants({ size: "lg" })}>
            <FolderCheckIcon />
            {t("nav.dossierCheck")}
          </Link>
        </div>
      </PageHeader>

      <dl className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <Stat icon={FolderKanbanIcon} label={t("nav.projects")} value={projects.length} note={t("dashboard.contractCount", { n: contracts })} />
        <Stat icon={RulerIcon} label={t("dashboard.drawingsChecked")} value={checks.drawings} note={t("dashboard.aiChecks")} />
        <Stat icon={FileSearchIcon} label={t("dashboard.documentsChecked")} value={checks.documents} note={t("dashboard.aiChecks")} />
        <Stat icon={LayersIcon} label={t("dashboard.typesChecked")} value={checkedTypes.length} note={t("dashboard.ofChecklistTypes", { n: checks.types.length })} />
      </dl>

      <div className="grid gap-6 xl:grid-cols-3">
        {/* The tooltip may reach past the card's edge */}
        <Card className="min-w-0 overflow-visible xl:col-span-2">
          <CardHeader>
            <CardTitle>{t("dashboard.checksPerDay")}</CardTitle>
            <CardDescription>{t("dashboard.last30Days")}</CardDescription>
          </CardHeader>
          <CardContent>
            <DailyChart days={checks.days} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>{t("dashboard.projectsByStructure")}</CardTitle>
          </CardHeader>
          <CardContent>
            <DonutChart parts={structures} unit={t("dashboard.projectUnit", { n: projects.length })} />
          </CardContent>
        </Card>
      </div>

      <div className="grid items-start gap-6 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>{t("dashboard.checksByType")}</CardTitle>
            <CardDescription>{t("dashboard.checksByTypeHint")}</CardDescription>
          </CardHeader>
          <CardContent>
            {checkedTypes.length === 0 ? (
              <EmptyState icon={LayersIcon} title={t("dashboard.noTypes")}>
                {t("dashboard.noTypesHint")}
              </EmptyState>
            ) : (
              <ul className="grid gap-4">
                {checkedTypes.map((t) => (
                  <li key={t.code} className="grid gap-1.5 text-sm">
                    <div className="flex items-baseline justify-between gap-4">
                      <span className="min-w-0 wrap-anywhere">{t.name}</span>
                      <span className="font-semibold tabular-nums">{t.count}</span>
                    </div>
                    <div aria-hidden className="h-2 rounded-r bg-chart-1" style={{ width: `${(t.count / most) * 100}%` }} />
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t("dashboard.newestProjects")}</CardTitle>
            <CardAction>
              <Link href="/projects" className={buttonVariants({ variant: "outline", size: "sm" })}>
                {t("common.viewAll")}
              </Link>
            </CardAction>
          </CardHeader>
          <CardContent>
            {projects.length === 0 ? (
              <EmptyState icon={FolderKanbanIcon} title={t("project.empty")} />
            ) : (
              <ul className="divide-y">
                {projects.slice(0, 5).map((p) => (
                  <li key={p.id} className="relative flex items-center justify-between gap-4 py-3 text-sm first:pt-0 last:pb-0">
                    <div className="grid min-w-0 gap-0.5">
                      <Link href={`/projects/${p.id}`} className="font-medium wrap-anywhere hover:underline after:absolute after:inset-0">
                        {p.name}
                      </Link>
                      <span className="font-mono text-xs text-muted-foreground">{p.code}</span>
                    </div>
                    <span className="shrink-0 text-muted-foreground tabular-nums">{t("dashboard.contractCount", { n: p.contractCount })}</span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

async function Stat({ icon: Icon, label, value, note }: { icon: LucideIcon; label: string; value: number; note: string }) {
  const t = await getT();
  return (
    <Card className="justify-between gap-2 px-(--card-spacing)">
      <dt className="flex items-start justify-between gap-2 text-muted-foreground">
        {label}
        <Icon aria-hidden className="size-5 shrink-0 text-brand" />
      </dt>
      <dd className="grid gap-1">
        <span className="text-3xl font-semibold">{value.toLocaleString(t.locale)}</span>
        <span className="text-xs text-muted-foreground">{note}</span>
      </dd>
    </Card>
  );
}
