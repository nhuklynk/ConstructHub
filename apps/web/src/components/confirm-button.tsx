"use client";

import { type ComponentProps, useState, useTransition } from "react";
import { ErrorNote } from "@/components/page";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useT } from "@/hooks/use-t";

/** A button that asks before it acts. onConfirm returns an error message, or nothing when it worked. */
export function ConfirmButton({
  title,
  description,
  confirmLabel,
  onConfirm,
  ...trigger
}: {
  title: string;
  description: string;
  confirmLabel: string;
  onConfirm: () => Promise<string | undefined>;
} & Omit<ComponentProps<typeof Button>, "title" | "onClick">) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        setError(undefined);
      }}
    >
      <DialogTrigger render={<Button {...trigger} />} />
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="pr-8 wrap-anywhere">{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        {error && <ErrorNote>{error}</ErrorNote>}
        <DialogFooter>
          <DialogClose render={<Button variant="outline" />}>{t("common.cancel")}</DialogClose>
          <Button
            variant="destructive"
            disabled={pending}
            onClick={() =>
              startTransition(async () => {
                const failed = await onConfirm();
                setError(failed);
                if (!failed) setOpen(false);
              })
            }
          >
            {pending ? t("common.processing") : confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
