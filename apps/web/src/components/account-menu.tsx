"use client";

import { Menu } from "@base-ui/react/menu";
import { ChevronsUpDownIcon, KeyRoundIcon, LogOutIcon, MoonIcon, SunIcon } from "lucide-react";
import { type ReactNode, useState, useTransition } from "react";
import { TextField } from "@/components/field";
import { FormDialog } from "@/components/form-dialog";
import { changePassword } from "@/services/actions";
import { logout } from "@/services/auth-actions";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { LANGUAGES, type Theme } from "@/constants/preferences";
import { usePreference } from "@/hooks/use-preference";
import { useT } from "@/hooks/use-t";
import type { User } from "@/types";
import { cn } from "@/lib/utils";

const ITEM = "min-h-9 gap-2 px-2";

/** A labelled two-way switch; the menu stays open after a choice. */
function ToggleRow({ label, value, onChange, options }: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: readonly { value: string; name: string; face: ReactNode }[];
}) {
  // Slides at once; `value` only follows when the server has rendered the page again.
  const [picked, setPicked] = useState(value);

  return (
    <DropdownMenuRadioGroup
      value={picked}
      onValueChange={(next) => {
        setPicked(next);
        onChange(next);
      }}
    >
      <DropdownMenuGroup className="flex min-h-11 items-center justify-between gap-3 pr-1">
        <DropdownMenuLabel className="px-2 text-sm font-normal text-popover-foreground">{label}</DropdownMenuLabel>
        <div className="relative flex rounded-full bg-muted p-0.5 ring-1 ring-border ring-inset">
          <span
            aria-hidden
            className={cn(
              "absolute h-8 w-11 rounded-full bg-primary shadow-sm transition-transform duration-200 ease-out",
              picked === options[1].value && "translate-x-full",
            )}
          />
          {options.map((option) => (
            <Menu.RadioItem
              key={option.value}
              value={option.value}
              aria-label={option.name}
              title={option.name}
              className="relative grid h-8 w-11 cursor-pointer place-items-center rounded-full text-xs font-semibold text-muted-foreground transition-colors outline-none select-none not-data-checked:hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:ring-offset-popover data-checked:text-primary-foreground [&_svg]:size-4"
            >
              {option.face}
            </Menu.RadioItem>
          ))}
        </div>
      </DropdownMenuGroup>
    </DropdownMenuRadioGroup>
  );
}

/** Who is signed in; opens to language, light/dark and sign out. */
export function AccountMenu({ user, theme }: { user: User; theme: Theme }) {
  const t = useT();
  const [, save] = usePreference();
  const [leaving, startLeaving] = useTransition();
  const [changing, setChanging] = useState(false);
  const detail = user.isAdmin ? t("user.administrator") : user.email;
  // Vietnamese names end with the given name.
  const initial = user.name.trim().split(/\s+/).at(-1)?.[0]?.toUpperCase();

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          aria-label={t("account.label", { name: user.name })}
          title={user.name}
          className="order-2 ml-auto flex min-h-11 min-w-0 items-center gap-3 rounded-lg p-1.5 text-left text-sm transition-colors outline-none hover:bg-sidebar-accent focus-visible:ring-2 focus-visible:ring-sidebar-ring data-popup-open:bg-sidebar-accent lg:order-3 lg:ml-0 lg:p-2 lg:group-data-collapsed/sidebar:justify-center"
        >
          <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full bg-sidebar-primary font-semibold text-sidebar">
            {initial}
          </span>
          <span className="hidden min-w-0 flex-1 lg:block lg:group-data-collapsed/sidebar:hidden">
            <span className="block truncate font-medium text-sidebar-accent-foreground">{user.name}</span>
            <span className="block truncate text-xs">{detail}</span>
          </span>
          <ChevronsUpDownIcon aria-hidden className="hidden size-4 shrink-0 lg:block lg:group-data-collapsed/sidebar:hidden" />
        </DropdownMenuTrigger>
        <DropdownMenuContent side="top" sideOffset={8} className="min-w-56">
          <div className="px-2 py-1.5 lg:hidden">
            <p className="truncate text-sm font-medium">{user.name}</p>
            <p className="truncate text-xs text-muted-foreground">{detail}</p>
          </div>
          <DropdownMenuSeparator className="lg:hidden" />
          <ToggleRow
            label={t("preferences.language")}
            value={t.locale}
            onChange={(value) => save("locale", value)}
            options={LANGUAGES.map(({ locale, short, name }) => ({ value: locale, name, face: short }))}
          />
          <ToggleRow
            label={t("account.appearance")}
            value={theme}
            onChange={(value) => save("theme", value)}
            options={[
              { value: "light", name: t("account.light"), face: <SunIcon /> },
              { value: "dark", name: t("account.dark"), face: <MoonIcon /> },
            ]}
          />
          <DropdownMenuSeparator />
          <DropdownMenuItem className={ITEM} onClick={() => setChanging(true)}>
            <KeyRoundIcon />
            {t("account.changePassword")}
          </DropdownMenuItem>
          <DropdownMenuItem className={ITEM} disabled={leaving} onClick={() => startLeaving(logout)}>
            <LogOutIcon />
            {t("account.signOut")}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <FormDialog
        action={changePassword}
        open={changing}
        onOpenChange={setChanging}
        title={t("account.changePassword")}
        description={t("account.changePasswordHint")}
        successMessage={t("account.passwordChanged")}
      >
        <TextField label={t("account.currentPassword")} name="currentPassword" type="password" required autoComplete="current-password" />
        <TextField label={t("account.newPassword")} name="newPassword" type="password" required minLength={8} autoComplete="new-password" hint={t("user.passwordHint")} />
        <TextField label={t("account.repeatPassword")} name="repeatPassword" type="password" required autoComplete="new-password" />
      </FormDialog>
    </>
  );
}
