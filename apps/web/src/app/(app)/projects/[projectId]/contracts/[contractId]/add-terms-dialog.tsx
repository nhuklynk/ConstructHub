"use client";

import { TextField } from "@/components/field";
import { FormDialog } from "@/components/form-dialog";
import { addTerms } from "../../../../actions";
import { TermsFields } from "../../dialogs";

export function AddTermsDialog({ projectId, contractId }: { projectId: string; contractId: string }) {
  return (
    <FormDialog
      action={addTerms.bind(null, projectId, contractId)}
      trigger="Thêm điều khoản"
      title="Điều khoản thanh toán mới"
      description="Áp dụng cho các đợt thanh toán có ngày chốt từ ngày hiệu lực trở đi."
      successMessage="Đã thêm điều khoản."
    >
      <div className="grid grid-cols-2 gap-4">
        <TextField label="Hiệu lực từ" name="effectiveFrom" type="date" required />
        <TextField label="Căn cứ / ghi chú" name="note" placeholder="Phụ lục số 01" />
      </div>
      <TermsFields />
    </FormDialog>
  );
}
