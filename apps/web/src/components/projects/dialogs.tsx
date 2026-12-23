"use client";

import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { ConfirmButton } from "@/components/confirm-button";
import { Field, TextField } from "@/components/field";
import { FormDialog } from "@/components/form-dialog";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import type { Account } from "@/types";
import { addMember, createContract, removeMember } from "@/services/actions";
import { uploadable, uploadFiles } from "@/services/upload";
import { DOSSIER_FILE_TYPES } from "@/constants/uploads";
import { useT } from "@/hooks/use-t";

export function AddMemberDialog({ projectId, users }: { projectId: string; users: Account[] }) {
  const t = useT();
  return (
    <FormDialog
      action={addMember.bind(null, projectId)}
      trigger={t("common.add")}
      triggerVariant="outline"
      title={t("member.add")}
      description={t("member.roleHint")}
      successMessage={t("member.added")}
    >
      <Field label={t("member.user")} required>
        <NativeSelect name="userId" defaultValue="" required>
          <NativeSelectOption value="">{t("member.choose")}</NativeSelectOption>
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

export function RemoveMemberButton({ projectId, userId, name }: { projectId: string; userId: string; name: string }) {
  const t = useT();
  return (
    <ConfirmButton
      variant="ghost"
      size="sm"
      aria-label={t("common.removeName", { name })}
      title={t("member.removeConfirm", { name })}
      description={t("member.removeHint")}
      confirmLabel={t("member.remove")}
      onConfirm={async () => {
        try {
          await removeMember(projectId, userId);
          toast.success(t("common.removedName", { name }));
        } catch {
          return t("member.removeFailed");
        }
      }}
    >
      {t("common.remove")}
    </ConfirmButton>
  );
}

export function CreateContractDialog({ projectId }: { projectId: string }) {
  const t = useT();
  const router = useRouter();
  return (
    <FormDialog
      action={async (_prev, form) => {
        const files = form.getAll("files").filter((f): f is File => f instanceof File && f.name !== "");
        form.delete("files"); // they go to storage, not through the server
        if (files.length === 0) return { error: t("contract.signedFileRequired") };
        if (!uploadable(files)) return { error: t("api.uploadRules") };
        const { error, contractId, itemCode } = await createContract(projectId, form);
        if (!contractId) return { error };
        const sent = itemCode ? await uploadFiles(projectId, contractId, itemCode, files) : undefined;
        router.push(`/projects/${projectId}/contracts/${contractId}${sent?.failed.length === 0 ? "" : "?upload=failed"}`);
        return { ok: Date.now() };
      }}
      trigger={t("contract.create")}
      title={t("contract.create")}
      description={t("contract.createSteps")}
      submitLabel={t("contract.uploadAndCreate")}
    >
      <Field label={t("contract.signedFile")} required hint={t("contract.signedFileHint")}>
        <Input name="files" type="file" multiple required accept={DOSSIER_FILE_TYPES} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-3">
        <TextField label={t("contract.number")} name="number" required placeholder="15/2026/HĐXD" />
        <div className="sm:col-span-2">
          <TextField label={t("contract.nameOptional")} name="title" />
        </div>
      </div>
    </FormDialog>
  );
}

export function TermsFields() {
  const t = useT();
  return (
    <div className="grid grid-cols-2 items-end gap-4 sm:grid-cols-4">
      <TextField label={t("terms.advancePercent")} name="advanceRate" required defaultValue="0" />
      <TextField label={t("terms.recoveryPercent")} name="recoveryRate" required defaultValue="0" />
      <TextField label={t("terms.retentionPercent")} name="retentionRate" required defaultValue="0" />
      <TextField label={t("terms.plannedPayments")} name="plannedPeriods" type="number" min={1} />
    </div>
  );
}
