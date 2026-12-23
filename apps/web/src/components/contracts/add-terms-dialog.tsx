"use client";

import { TextField } from "@/components/field";
import { FormDialog } from "@/components/form-dialog";
import { addTerms } from "@/services/actions";
import { TermsFields } from "@/components/projects/dialogs";
import { useT } from "@/hooks/use-t";

export function AddTermsDialog({ projectId, contractId }: { projectId: string; contractId: string }) {
  const t = useT();
  return (
    <FormDialog
      action={addTerms.bind(null, projectId, contractId)}
      trigger={t("terms.add")}
      triggerVariant="outline"
      title={t("terms.new")}
      description={t("terms.newHint")}
      successMessage={t("terms.added")}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label={t("terms.effectiveFrom")} name="effectiveFrom" type="date" required />
        <TextField label={t("terms.basis")} name="note" placeholder={t("terms.basisPlaceholder")} />
      </div>
      <TermsFields />
    </FormDialog>
  );
}
