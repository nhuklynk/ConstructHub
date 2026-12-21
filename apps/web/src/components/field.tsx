import type { ComponentProps, ReactNode } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <Label className="grid gap-1.5 font-normal">
      <span className="font-medium">{label}</span>
      {children}
      {hint && <span className="text-xs text-muted-foreground">{hint}</span>}
    </Label>
  );
}

export function TextField({ label, hint, ...props }: { label: string; hint?: string } & ComponentProps<typeof Input>) {
  return (
    <Field label={label} hint={hint}>
      <Input {...props} />
    </Field>
  );
}

export function SelectField({
  label,
  options,
  ...props
}: { label: string; options: Record<string, string> } & ComponentProps<typeof NativeSelect>) {
  return (
    <Field label={label}>
      <NativeSelect {...props}>
        {Object.entries(options).map(([value, text]) => (
          <NativeSelectOption key={value} value={value}>
            {text}
          </NativeSelectOption>
        ))}
      </NativeSelect>
    </Field>
  );
}
