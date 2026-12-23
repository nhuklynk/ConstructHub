import { notFound } from "next/navigation";
import { PageHeader } from "@/components/page";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { api } from "@/services/api";
import { getT } from "@/lib/i18n/server";
import type { Account, Me, Role } from "@/types";
import { AccountStatusButton, AssignRoleDialog, CreateUserDialog, ResetPasswordDialog } from "@/components/users/user-controls";

export default async function UsersPage() {
  const t = await getT();
  const me = await api<Me>("/auth/me");
  if (!me.isAdmin) notFound();
  const [accounts, roles] = await Promise.all([api<Account[]>("/users/all"), api<Role[]>("/roles")]);

  return (
    <div className="grid gap-6">
      <PageHeader title={t("user.title")} description={t("user.description")}>
        <CreateUserDialog roles={roles} />
      </PageHeader>
      <Card className="py-0">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("user.fullName")}</TableHead>
              <TableHead>{t("user.email")}</TableHead>
              <TableHead>{t("role.title")}</TableHead>
              <TableHead>{t("user.status")}</TableHead>
              <TableHead><span className="sr-only">{t("common.actions")}</span></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {accounts.map((account) => (
              <TableRow key={account.id}>
                <TableCell className="font-medium">{account.name}</TableCell>
                <TableCell>{account.email}</TableCell>
                <TableCell>{account.isAdmin ? <Badge>{t("user.administrator")}</Badge> : t.known(account.role.name)}</TableCell>
                <TableCell>
                  <Badge variant={account.active ? "success" : account.pending ? "warning" : "outline"}>{account.active ? t("user.active") : account.pending ? t("user.pending") : t("user.locked")}</Badge>
                </TableCell>
                <TableCell className="text-right">
                  {account.id === me.id ? <span className="text-muted-foreground">{t("user.yourAccount")}</span> : (
                    <div className="flex justify-end gap-1">
                      <AssignRoleDialog account={account} roles={roles} />
                      <ResetPasswordDialog account={account} />
                      <AccountStatusButton account={account} />
                    </div>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}
