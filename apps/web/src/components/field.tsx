import type { ComponentProps, ReactNode } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import type { MessageKey } from "@/lib/i18n";
import { useT } from "@/hooks/use-t";

export function Field({ label, hint, required, children }: { label: string; hint?: string; required?: boolean; children: ReactNode }) {
  return (
    <Label className="grid gap-1.5 font-normal">
      <span className="font-medium">
        {label}
        {required && <span aria-hidden className="text-destructive"> *</span>}
      </span>
      {children}
      {hint && <span className="text-xs leading-normal text-muted-foreground">{hint}</span>}
    </Label>
  );
}

export function TextField({ label, hint, ...props }: { label: string; hint?: string } & ComponentProps<typeof Input>) {
  return (
    <Field label={label} hint={hint} required={props.required}>
      <Input {...props} />
    </Field>
  );
}

export function SelectField({
  label,
  options,
  ...props
}: { label: string; options: Record<string, MessageKey> } & ComponentProps<typeof NativeSelect>) {
  const t = useT();
  return (
    <Field label={label}>
      <NativeSelect {...props}>
        {Object.entries(options).map(([value, text]) => (
          <NativeSelectOption key={value} value={value}>
            {t(text)}
          </NativeSelectOption>
        ))}
      </NativeSelect>
    </Field>
  );
}
