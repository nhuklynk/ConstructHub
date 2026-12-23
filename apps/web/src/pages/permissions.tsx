import { notFound } from "next/navigation";
import { PageHeader } from "@/components/page";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { api } from "@/services/api";
import { permissionLabel } from "@/constants/labels";
import { getT } from "@/lib/i18n/server";
import type { Me, Role } from "@/types";
import { CreateRoleDialog, DeleteRoleButton, EditRoleDialog } from "@/components/permissions/role-controls";

export default async function RolesPage() {
  const t = await getT();
  const me = await api<Me>("/auth/me");
  if (!me.isAdmin) notFound();
  const roles = await api<Role[]>("/roles");

  return (
    <div className="grid gap-6">
      <PageHeader
        title={t("role.permissions")}
        description={t("role.description")}
      >
        <CreateRoleDialog />
      </PageHeader>
      <Card className="py-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("role.title")}</TableHead>
              <TableHead>{t("role.permission")}</TableHead>
              <TableHead className="text-right">{t("role.userCount")}</TableHead>
              <TableHead><span className="sr-only">{t("common.actions")}</span></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {roles.map((role) => (
              <TableRow key={role.id}>
                <TableCell className="align-top">
                  <div className="font-medium wrap-anywhere">{t.known(role.name)}</div>
                  <Badge variant={role.isDefault ? "secondary" : "outline"} className="mt-1">{role.isDefault ? t("role.isDefault") : t("role.custom")}</Badge>
                </TableCell>
                <TableCell className="min-w-64 align-top whitespace-normal">
                  {role.permissions.length === 0 ? (
                    <span className="text-muted-foreground">{t("role.viewOnly")}</span>
                  ) : (
                    <ul className="grid gap-x-4 gap-y-1 xl:grid-cols-2">
                      {role.permissions.map((permission) => (
                        <li key={permission}>{t(permissionLabel[permission])}</li>
                      ))}
                    </ul>
                  )}
                </TableCell>
                <TableCell className="text-right align-top tabular-nums">{role.userCount}</TableCell>
                <TableCell className="align-top">
                  <div className="flex justify-end gap-1">
                    <EditRoleDialog role={role} />
                    {!role.isDefault && <DeleteRoleButton role={role} />}
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}
