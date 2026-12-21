"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { Field, SelectField, TextField } from "@/components/field";
import { FormDialog } from "@/components/form-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { projectRoleLabel } from "@/lib/format";
import type { User } from "@/lib/types";
import { createContract, removeMember, setMember } from "../../actions";

export function AddMemberDialog({ projectId, users }: { projectId: string; users: User[] }) {
  return (
    <FormDialog
      action={setMember.bind(null, projectId)}
      trigger="Thêm"
      title="Thêm thành viên"
      description="Quyền được gán theo từng dự án."
      successMessage="Đã thêm thành viên."
    >
      <Field label="Người dùng">
        <NativeSelect name="userId" defaultValue="" required>
          <NativeSelectOption value="">Chọn người dùng</NativeSelectOption>
          {users.map((u) => (
            <NativeSelectOption key={u.id} value={u.id}>
              {u.name} ({u.email})
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </Field>
      <SelectField label="Vai trò" name="role" options={projectRoleLabel} defaultValue="VIEWER" />
    </FormDialog>
  );
}

export function RemoveMemberButton({ projectId, userId, name }: { projectId: string; userId: string; name: string }) {
  const [pending, startTransition] = useTransition();
  return (
    <Button
      variant="ghost"
      size="sm"
      disabled={pending}
      onClick={() => {
        if (!confirm(`Gỡ ${name} khỏi dự án?`)) return;
        startTransition(async () => {
          try {
            await removeMember(projectId, userId);
            toast.success(`Đã gỡ ${name}.`);
          } catch {
            toast.error("Không gỡ được thành viên.");
          }
        });
      }}
    >
      Gỡ
    </Button>
  );
}

export function CreateContractDialog({ projectId }: { projectId: string }) {
  return (
    <FormDialog
      action={createContract.bind(null, projectId)}
      trigger="Tạo hợp đồng"
      title="Tạo hợp đồng"
      description="Bước 1: tải lên file hợp đồng đã ký. Bước 2: sau khi tạo, bạn được chuyển sang Bộ hồ sơ quyết toán của hợp đồng, có danh mục từng tài liệu cần nộp theo checklist và nút tải lên cho từng mục."
      submitLabel="Tải lên và tạo"
    >
      <Field label="File hợp đồng đã ký" hint="PDF hoặc ảnh scan, có thể chọn nhiều file. Tối đa 50 MB mỗi file.">
        <Input name="files" type="file" multiple required accept=".pdf,image/*,.doc,.docx" />
      </Field>
      <div className="grid grid-cols-3 gap-4">
        <TextField label="Số hợp đồng" name="number" required placeholder="15/2026/HĐXD" />
        <div className="col-span-2">
          <TextField label="Tên hợp đồng (không bắt buộc)" name="title" />
        </div>
      </div>
    </FormDialog>
  );
}

export function TermsFields() {
  return (
    <div className="grid grid-cols-4 gap-4">
      <TextField label="Tạm ứng (%)" name="advanceRate" required defaultValue="0" />
      <TextField label="Thu hồi mỗi đợt (%)" name="recoveryRate" required defaultValue="0" />
      <TextField label="Giữ lại (%)" name="retentionRate" required defaultValue="0" />
      <TextField label="Số đợt dự kiến" name="plannedPeriods" type="number" min={1} />
    </div>
  );
}
