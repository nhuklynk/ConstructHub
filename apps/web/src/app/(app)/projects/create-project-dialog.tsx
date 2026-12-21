"use client";

import { Field, SelectField, TextField } from "@/components/field";
import { FormDialog } from "@/components/form-dialog";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { structureTypeLabel, workTypeLabel } from "@/lib/format";
import type { User } from "@/lib/types";
import { createProject } from "../actions";

export function CreateProjectDialog({ users }: { users: User[] }) {
  return (
    <FormDialog action={createProject} trigger="Tạo dự án" title="Tạo dự án" successMessage="Đã tạo dự án.">
      <div className="grid grid-cols-3 gap-4">
        <TextField label="Mã dự án" name="code" required placeholder="QL1A-01" />
        <div className="col-span-2">
          <TextField label="Tên dự án" name="name" required />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <SelectField label="Loại công trình" name="structureType" options={structureTypeLabel} />
        <SelectField label="Loại công việc" name="workType" options={workTypeLabel} />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <TextField label="Nguồn vốn" name="fundingSource" />
        <TextField label="Địa điểm" name="location" />
      </div>
      <TextField label="Tuyến" name="route" placeholder="QL1A, Km0+000 – Km5+000" />
      <div className="grid grid-cols-2 gap-4">
        <TextField label="Khởi công dự kiến" name="startDate" type="date" />
        <TextField label="Hoàn thành dự kiến" name="endDate" type="date" />
      </div>
      <Field label="Quản lý dự án" hint="Người này có thể tạo hợp đồng và thêm thành viên.">
        <NativeSelect name="managerId" defaultValue="">
          <NativeSelectOption value="">Chưa chọn</NativeSelectOption>
          {users.map((u) => (
            <NativeSelectOption key={u.id} value={u.id}>
              {u.name} ({u.email})
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </Field>
    </FormDialog>
  );
}
