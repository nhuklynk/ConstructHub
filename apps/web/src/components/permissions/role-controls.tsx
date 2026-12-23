"use client";

import { toast } from "sonner";
import { ConfirmButton } from "@/components/confirm-button";
import { TextField } from "@/components/field";
import { FormDialog } from "@/components/form-dialog";
import { Label } from "@/components/ui/label";
import { permissionLabel } from "@/constants/labels";
import { useT } from "@/hooks/use-t";
import type { Permission, Role } from "@/types";
import { createRole, deleteRole, updateRole } from "@/services/actions";

function PermissionFields({ granted = [] }: { granted?: Permission[] }) {
  const t = useT();
  return (
    <fieldset>
      <legend className="mb-1 text-sm font-medium">{t("role.permission")}</legend>
      {(Object.keys(permissionLabel) as Permission[]).map((permission) => (
        <Label key={permission} className="min-h-9 cursor-pointer font-normal">
          <input type="checkbox" name="permission" value={permission} defaultChecked={granted.includes(permission)} className="size-4 accent-primary" />
          {t(permissionLabel[permission])}
        </Label>
      ))}
    </fieldset>
  );
}

export function CreateRoleDialog() {
  const t = useT();
  return (
    <FormDialog action={createRole} trigger={t("role.create")} title={t("role.create")} successMessage={t("role.created")}>
      <TextField label={t("role.name")} name="name" required maxLength={100} autoComplete="off" />
      <PermissionFields />
    </FormDialog>
  );
}

export function EditRoleDialog({ role }: { role: Role }) {
  const t = useT();
  return (
    <FormDialog
      action={updateRole.bind(null, role.id)}
      trigger={t("common.edit")}
      triggerIcon={null}
      triggerVariant="ghost"
      title={t("role.edit", { name: t.known(role.name) })}
      description={t("role.editHint")}
    >
      {!role.isDefault && <TextField label={t("role.name")} name="name" required maxLength={100} defaultValue={role.name} autoComplete="off" />}
      <PermissionFields granted={role.permissions} />
    </FormDialog>
  );
}

export function DeleteRoleButton({ role }: { role: Role }) {
  const t = useT();
  return (
    <ConfirmButton
      variant="ghost"
      title={t("role.deleteConfirm", { name: role.name })}
      description={t("role.deleteHint")}
      confirmLabel={t("common.delete")}
      onConfirm={async () => {
        const result = await deleteRole(role.id);
        if (result.error) return result.error;
        toast.success(t("role.deleted"));
      }}
    >
      {t("common.delete")}
    </ConfirmButton>
  );
}
