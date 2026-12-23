"use client";

import { Field, SelectField, TextField } from "@/components/field";
import { FormDialog } from "@/components/form-dialog";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { structureTypeLabel, workTypeLabel } from "@/constants/labels";
import type { Account } from "@/types";
import { createProject } from "@/services/actions";
import { useT } from "@/hooks/use-t";

export function CreateProjectDialog({ users }: { users: Account[] }) {
  const t = useT();
  return (
    <FormDialog action={createProject} trigger={t("project.create")} title={t("project.create")} successMessage={t("project.created")}>
      <div className="grid gap-4 sm:grid-cols-3">
        <TextField label={t("project.projectCode")} name="code" required placeholder="QL1A-01" />
        <div className="sm:col-span-2">
          <TextField label={t("project.name")} name="name" required />
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField label={t("project.structureType")} name="structureType" options={structureTypeLabel} />
        <SelectField label={t("project.workType")} name="workType" options={workTypeLabel} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label={t("project.fundingSource")} name="fundingSource" />
        <TextField label={t("project.location")} name="location" />
      </div>
      <TextField label={t("project.route")} name="route" placeholder="QL1A, Km0+000 – Km5+000" />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label={t("project.plannedStart")} name="startDate" type="date" />
        <TextField label={t("project.plannedEnd")} name="endDate" type="date" />
      </div>
      <Field label={t("member.first")} hint={t("member.roleHint")}>
        <NativeSelect name="memberId" defaultValue="">
          <NativeSelectOption value="">{t("common.notSelected")}</NativeSelectOption>
          {users.map((u) => (
            <NativeSelectOption key={u.id} value={u.id}>
              {u.name} ({u.email}) · {u.isAdmin ? t("user.administrator") : t.known(u.role.name)}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </Field>
    </FormDialog>
  );
}
