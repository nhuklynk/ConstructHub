"use client";

import { type FormEvent, type ReactNode, startTransition, useActionState, useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

export type FormState = { error?: string; ok?: number };
type Action = (prev: FormState, form: FormData) => Promise<FormState>;

/** A dialog with a form bound to a server action. Closes and toasts on success, shows the API error otherwise. */
export function FormDialog({
  action,
  trigger,
  title,
  description,
  submitLabel = "Lưu",
  successMessage = "Đã lưu.",
  children,
}: {
  action: Action;
  trigger: string;
  title: string;
  description?: string;
  submitLabel?: string;
  successMessage?: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState(action, {});

  useEffect(() => {
    if (state.ok) {
      setOpen(false);
      toast.success(successMessage);
    }
  }, [state.ok, successMessage]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button />}>{trigger}</DialogTrigger>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        <form onSubmit={submitKeepingValues(formAction)} className="grid gap-4">
          {children}
          {state.error && <p className="text-sm text-destructive">{state.error}</p>}
          <DialogFooter>
            <Button type="submit" disabled={pending}>
              {pending ? "Đang lưu…" : submitLabel}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/**
 * React resets a form after its action runs, which would wipe what the user
 * typed when the server rejects it. Submitting through onSubmit keeps the values.
 */
export function submitKeepingValues(dispatch: (form: FormData) => void) {
  return (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    startTransition(() => dispatch(form));
  };
}
