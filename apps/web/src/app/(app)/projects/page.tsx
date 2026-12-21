import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { api } from "@/lib/api";
import { formatDate, projectRoleLabel, structureTypeLabel, workTypeLabel } from "@/lib/format";
import type { ProjectListItem, User } from "@/lib/types";
import { CreateProjectDialog } from "./create-project-dialog";

export default async function ProjectsPage() {
  const [me, projects] = await Promise.all([api<User>("/auth/me"), api<ProjectListItem[]>("/projects")]);
  const users = me.isAdmin ? await api<User[]>("/users") : [];

  return (
    <div className="grid gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Dự án</h1>
          <p className="text-sm text-muted-foreground">
            {me.isAdmin ? "Tất cả dự án trong hệ thống" : "Các dự án bạn tham gia"}
          </p>
        </div>
        {me.isAdmin && <CreateProjectDialog users={users} />}
      </div>

      <Card>
        <CardContent>
          {projects.length === 0 ? (
            <p className="py-10 text-center text-sm text-muted-foreground">
              Chưa có dự án nào.{!me.isAdmin && " Nhờ quản trị hệ thống thêm bạn vào dự án."}
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Mã</TableHead>
                  <TableHead>Tên dự án</TableHead>
                  <TableHead>Loại</TableHead>
                  <TableHead>Thời gian</TableHead>
                  <TableHead className="text-right">Hợp đồng</TableHead>
                  <TableHead>Vai trò của bạn</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {projects.map((p) => (
                  <TableRow key={p.id} className="relative">
                    <TableCell className="font-mono text-xs">{p.code}</TableCell>
                    <TableCell>
                      <Link href={`/projects/${p.id}`} className="font-medium hover:underline after:absolute after:inset-0">
                        {p.name}
                      </Link>
                    </TableCell>
                    <TableCell>
                      {structureTypeLabel[p.structureType]} · {workTypeLabel[p.workType]}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {formatDate(p.startDate)} – {formatDate(p.endDate)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{p.contractCount}</TableCell>
                    <TableCell>
                      {p.myRole ? <Badge variant="secondary">{projectRoleLabel[p.myRole]}</Badge> : <span className="text-muted-foreground">—</span>}
                    </TableCell>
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
