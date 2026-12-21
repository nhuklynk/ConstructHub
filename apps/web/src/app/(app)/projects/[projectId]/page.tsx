import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { api } from "@/lib/api";
import { contractTypeLabel, formatDate, formatRate, formatVnd, projectRoleLabel, structureTypeLabel, workTypeLabel } from "@/lib/format";
import type { Contract, ProjectDetail, User } from "@/lib/types";
import { AddMemberDialog, CreateContractDialog, RemoveMemberButton } from "./dialogs";

export default async function ProjectPage({ params }: { params: Promise<{ projectId: string }> }) {
  const { projectId } = await params;
  const [me, project, contracts] = await Promise.all([
    api<User>("/auth/me"),
    api<ProjectDetail>(`/projects/${projectId}`),
    api<Contract[]>(`/projects/${projectId}/contracts`),
  ]);
  // UI hint only; the API enforces the same rule.
  const canManage = me.isAdmin || project.myRole === "MANAGER";
  const users = canManage ? await api<User[]>("/users") : [];
  const nonMembers = users.filter((u) => !project.members.some((m) => m.user.id === u.id));

  return (
    <div className="grid gap-6">
      <div>
        <p className="text-sm text-muted-foreground">
          <Link href="/projects" className="hover:underline">Dự án</Link> / {project.code}
        </p>
        <h1 className="text-2xl font-semibold">{project.name}</h1>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Thông tin dự án</CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm">
              <Info label="Loại công trình" value={structureTypeLabel[project.structureType]} />
              <Info label="Loại công việc" value={workTypeLabel[project.workType]} />
              <Info label="Nguồn vốn" value={project.fundingSource} />
              <Info label="Địa điểm" value={project.location} />
              <Info label="Tuyến" value={project.route} />
              <Info label="Thời gian" value={`${formatDate(project.startDate)} – ${formatDate(project.endDate)}`} />
            </dl>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Thành viên</CardTitle>
            {canManage && <AddMemberDialog projectId={projectId} users={nonMembers} />}
          </CardHeader>
          <CardContent className="grid gap-3">
            {project.members.length === 0 && <p className="text-sm text-muted-foreground">Chưa có thành viên.</p>}
            {project.members.map((m) => (
              <div key={m.user.id} className="flex items-center justify-between gap-2 text-sm">
                <div>
                  <div className="font-medium">{m.user.name}</div>
                  <div className="text-xs text-muted-foreground">{projectRoleLabel[m.role]}</div>
                </div>
                {canManage && <RemoveMemberButton projectId={projectId} userId={m.user.id} name={m.user.name} />}
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Hợp đồng</CardTitle>
          {canManage && <CreateContractDialog projectId={projectId} />}
        </CardHeader>
        <CardContent>
          {contracts.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">Chưa có hợp đồng.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Số hợp đồng</TableHead>
                  <TableHead>Tên</TableHead>
                  <TableHead>Ngày ký</TableHead>
                  <TableHead>Loại</TableHead>
                  <TableHead className="text-right">Giá trị trước thuế</TableHead>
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
                    <TableCell>{c.title ?? ""}</TableCell>
                    <TableCell>{formatDate(c.signedDate)}</TableCell>
                    <TableCell>
                      {c.type && <Badge variant="outline">{contractTypeLabel[c.type]}</Badge>}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{formatVnd(c.valueExclVat)}</TableCell>
                    <TableCell className="text-right tabular-nums">{formatRate(c.vatRate)}</TableCell>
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

function Info({ label, value }: { label: string; value: string | null }) {
  return (
    <div>
      <dt className="text-muted-foreground">{label}</dt>
      <dd>{value || "—"}</dd>
    </div>
  );
}
