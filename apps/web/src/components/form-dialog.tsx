"use client";

import { type ComponentProps, type FormEvent, type ReactNode, startTransition, useActionState, useState } from "react";
import { PlusIcon } from "lucide-react";
import { toast } from "sonner";
import { ErrorNote } from "@/components/page";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useT } from "@/hooks/use-t";

export type FormState = { error?: string; ok?: number };
type Action = (prev: FormState, form: FormData) => Promise<FormState>;

/** A dialog with a form bound to a server action. Closes and toasts on success, shows the API error otherwise. */
export function FormDialog({
  action,
  open: controlled,
  onOpenChange,
  trigger = "",
  triggerIcon = <PlusIcon />,
  triggerVariant,
  iconOnly,
  title,
  description,
  submitLabel,
  successMessage,
  children,
}: {
  action: Action;
  /** With `onOpenChange`: opened from elsewhere, such as a menu item, instead of by `trigger`. */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  trigger?: string;
  triggerIcon?: ReactNode;
  /** Leave out for the page's one primary action. */
  triggerVariant?: ComponentProps<typeof Button>["variant"];
  /** Shows only the icon; `trigger` becomes its accessible name and tooltip. */
  iconOnly?: boolean;
  title: string;
  description?: string;
  submitLabel?: string;
  successMessage?: string;
  children: ReactNode;
}) {
  const t = useT();
  const [own, setOwn] = useState(false);
  const open = controlled ?? own;
  const setOpen = onOpenChange ?? setOwn;
  const [state, formAction, pending] = useActionState(async (prev: FormState, form: FormData) => {
    const next = await action(prev, form);
    if (next.ok) {
      setOpen(false);
      toast.success(successMessage ?? t("common.saved"));
    }
    return next;
  }, {});

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {trigger && (
        <DialogTrigger
          render={<Button variant={triggerVariant} {...(iconOnly && { size: "icon", "aria-label": trigger, title: trigger })} />}
        >
          {triggerIcon}
          {!iconOnly && trigger}
        </DialogTrigger>
      )}
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        <form onSubmit={submitKeepingValues(formAction)} className="grid gap-4">
          {children}
          {state.error && <ErrorNote>{state.error}</ErrorNote>}
          <DialogFooter>
            <DialogClose render={<Button variant="outline" />}>{t("common.cancel")}</DialogClose>
            <Button type="submit" disabled={pending}>
              {pending ? t("common.saving") : (submitLabel ?? t("common.save"))}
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
