"use client";

import { useActionState } from "react";
import { ErrorNote } from "@/components/page";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { login } from "@/services/auth-actions";
import { useT } from "@/hooks/use-t";

export function LoginForm({ googleError }: { googleError?: string }) {
  const t = useT();
  const [state, action, pending] = useActionState(login, {});
  const error = state.error ?? googleError;

  return (
    <div className="grid w-full max-w-sm gap-6">
      <div className="grid gap-1">
        <h1 className="text-2xl font-semibold">{t("login.title")}</h1>
        <p className="text-sm text-muted-foreground">{t("login.hint")}</p>
      </div>
      {/* A plain form action: it posts even before JavaScript loads, and never puts the password in the URL. */}
      <form action={action} className="grid gap-4">
        <div className="grid gap-2">
          <Label htmlFor="email">{t("login.username")}</Label>
          <Input id="email" name="email" autoComplete="username" required defaultValue={state.email} key={state.email} />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="password">{t("login.password")}</Label>
          <Input id="password" name="password" type="password" autoComplete="current-password" required />
        </div>
        {error && <ErrorNote>{error}</ErrorNote>}
        <Button type="submit" size="lg" disabled={pending}>
          {pending ? t("login.pending") : t("login.title")}
        </Button>
      </form>
      {/* Not a Link: prefetching this route would overwrite the state cookie. */}
      <a href="/login/google" className={cn(buttonVariants({ variant: "outline", size: "lg" }))}>
        <svg aria-hidden viewBox="0 0 24 24">
          <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1z" />
          <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23z" />
          <path fill="#FBBC05" d="M5.84 14.1a6.6 6.6 0 0 1 0-4.2V7.06H2.18a11 11 0 0 0 0 9.88z" />
          <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15A11 11 0 0 0 2.18 7.06L5.84 9.9C6.71 7.3 9.14 5.38 12 5.38z" />
        </svg>
        {t("login.google")}
      </a>
    </div>
  );
}
