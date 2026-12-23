"use client";

import { KeyRoundIcon, LockIcon, LockOpenIcon, UserCheckIcon, UserCogIcon } from "lucide-react";
import { toast } from "sonner";
import { ConfirmButton } from "@/components/confirm-button";
import { Field, TextField } from "@/components/field";
import { FormDialog } from "@/components/form-dialog";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { useT } from "@/hooks/use-t";
import type { Account, Role } from "@/types";
import { createUser, resetPassword, updateUser } from "@/services/actions";

function RoleOptions({ roles }: { roles: Role[] }) {
  const t = useT();
  return roles.map((role) => (
    <NativeSelectOption key={role.id} value={role.id}>
      {t.known(role.name)}
    </NativeSelectOption>
  ));
}

export function CreateUserDialog({ roles }: { roles: Role[] }) {
  const t = useT();
  return (
    <FormDialog action={createUser} trigger={t("user.create")} title={t("user.create")} successMessage={t("user.created")}>
      <TextField label={t("user.fullName")} name="name" required autoComplete="off" />
      <TextField label={t("user.email")} name="email" type="email" required autoComplete="off" />
      <TextField label={t("login.password")} name="password" type="password" required minLength={8} autoComplete="new-password" hint={t("user.passwordHint")} />
      <Field label={t("role.title")} required>
        <NativeSelect name="roleId" defaultValue="" required>
          <NativeSelectOption value="">{t("common.notSelected")}</NativeSelectOption>
          <RoleOptions roles={roles} />
        </NativeSelect>
      </Field>
      <Label className="font-normal">
        <input type="checkbox" name="isAdmin" className="size-4 accent-primary" />
        {t("user.isAdmin")}
      </Label>
    </FormDialog>
  );
}

/** Role and administrator right of one account. */
export function AssignRoleDialog({ account, roles }: { account: Account; roles: Role[] }) {
  const t = useT();
  const title = t("role.ofUser", { name: account.name });
  return (
    <FormDialog
      action={(_prev, form) => updateUser(account.id, { roleId: String(form.get("roleId")), isAdmin: form.get("isAdmin") === "on" })}
      trigger={title}
      triggerIcon={<UserCogIcon />}
      triggerVariant="ghost"
      iconOnly
      title={title}
    >
      <Field label={t("role.title")}>
        <NativeSelect name="roleId" defaultValue={account.role.id}>
          <RoleOptions roles={roles} />
        </NativeSelect>
      </Field>
      <Label className="font-normal">
        <input type="checkbox" name="isAdmin" defaultChecked={account.isAdmin} className="size-4 accent-primary" />
        {t("user.isAdmin")}
      </Label>
    </FormDialog>
  );
}

export function ResetPasswordDialog({ account }: { account: Account }) {
  const t = useT();
  const title = t("user.resetPassword", { name: account.name });
  return (
    <FormDialog
      action={resetPassword.bind(null, account.id)}
      trigger={title}
      triggerIcon={<KeyRoundIcon />}
      triggerVariant="ghost"
      iconOnly
      title={title}
      description={t("user.resetPasswordHint")}
    >
      <TextField label={t("account.newPassword")} name="password" type="password" required minLength={8} autoComplete="new-password" hint={t("user.passwordHint")} />
    </FormDialog>
  );
}

/** Approves, locks or unlocks an account. */
export function AccountStatusButton({ account }: { account: Account }) {
  const t = useT();
  const { id, name, active, pending } = account;
  const action = active ? "user.lock" : pending ? "user.approve" : "user.unlock";
  const Icon = active ? LockIcon : pending ? UserCheckIcon : LockOpenIcon;
  return (
    <ConfirmButton
      variant="ghost"
      size="icon"
      aria-label={t(action)}
      title={t(`${action}Confirm`, { name })}
      description={t(`${action}Hint`)}
      confirmLabel={t(action)}
      onConfirm={async () => {
        const result = await updateUser(id, { active: !active });
        if (result.error) return result.error;
        toast.success(t("common.saved"));
      }}
    >
      <span title={t(action)}>
        <Icon />
      </span>
    </ConfirmButton>
  );
}
