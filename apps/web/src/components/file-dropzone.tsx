"use client";

import { type LucideIcon, UploadIcon } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import type { MessageKey } from "@/lib/i18n";
import { useT } from "@/hooks/use-t";

/** What the AI services can read. A dropped file bypasses the input's accept list, so check it with isReadable. */
export const READABLE_TYPES = "application/pdf,image/png,image/jpeg,image/gif,image/webp";
export const isReadable = (file: File) => READABLE_TYPES.split(",").includes(file.type);

/** Large target to drop files on or click; the caller owns the file input that a click opens. */
export function FileDropzone({
  title,
  hint,
  onOpen,
  onFiles,
}: {
  title: string;
  hint: string;
  onOpen: () => void;
  onFiles: (files: File[]) => void;
}) {
  const [dragging, setDragging] = useState(false);
  return (
    <button
      type="button"
      onClick={onOpen}
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        onFiles([...e.dataTransfer.files]);
      }}
      className={cn(
        "flex flex-col items-center gap-3 rounded-xl border-2 border-dashed bg-card px-4 py-10 sm:px-6 sm:py-14 text-center transition-colors outline-none border-input hover:border-primary hover:bg-muted/40 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 [&>*]:pointer-events-none",
        dragging && "border-brand bg-brand/5",
      )}
    >
      <span className="flex size-12 items-center justify-center rounded-full bg-muted">
        <UploadIcon className="size-5" />
      </span>
      <span className="font-medium">{title}</span>
      <span className="text-sm text-muted-foreground">{hint}</span>
    </button>
  );
}

export type Check = { icon: LucideIcon; title: MessageKey; text: MessageKey };

/** What the AI will look at, shown until there are results. */
export function CheckList({ checks }: { checks: Check[] }) {
  const t = useT();
  return (
    <section className="grid gap-3">
      <h2 className="text-sm font-semibold">{t("upload.whatAiChecks")}</h2>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {checks.map(({ icon: Icon, title, text }) => (
          <li key={title} className="grid content-start gap-1 rounded-xl border bg-card p-4">
            <Icon aria-hidden className="mb-1 size-5 text-brand" />
            <span className="text-sm font-medium">{t(title)}</span>
            <span className="text-xs text-muted-foreground">{t(text)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
