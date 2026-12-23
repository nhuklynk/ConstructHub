"use client";

import { Trash2Icon } from "lucide-react";
import { toast } from "sonner";
import { ConfirmButton } from "@/components/confirm-button";
import { removeProject } from "@/services/actions";
import { useT } from "@/hooks/use-t";

export function RemoveProjectButton({ projectId, name }: { projectId: string; name: string }) {
  const t = useT();
  return (
    <ConfirmButton
      variant="ghost"
      size="icon-sm"
      className="relative z-10" // above the row-wide link
      aria-label={t("project.deleteName", { name })}
      title={t("project.deleteConfirm", { name })}
      description={t("project.deleteHint")}
      confirmLabel={t("project.delete")}
      onConfirm={async () => {
        const result = await removeProject(projectId);
        if (result?.error) return result.error;
        toast.success(t("project.deleted", { name }));
      }}
    >
      <Trash2Icon />
    </ConfirmButton>
  );
}
