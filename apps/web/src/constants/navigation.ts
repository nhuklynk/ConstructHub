import { FolderCheckIcon, FolderKanbanIcon, LayoutDashboardIcon, RulerIcon, ShieldCheckIcon, UsersIcon } from "lucide-react";

/** `admin` mirrors AdminGuard in the API; every signed-in user may open the rest. */
export const NAV_GROUPS = [
  {
    id: "work",
    label: "nav.workspace",
    admin: false,
    links: [
      { href: "/dashboard", label: "nav.dashboard", icon: LayoutDashboardIcon },
      { href: "/projects", label: "nav.projects", icon: FolderKanbanIcon },
    ],
  },
  {
    id: "ai",
    label: "nav.aiChecks",
    admin: false,
    links: [
      { href: "/check", label: "nav.dossierCheck", icon: FolderCheckIcon },
      { href: "/drawings", label: "nav.drawingCheck", icon: RulerIcon },
    ],
  },
  {
    id: "admin",
    label: "nav.administration",
    admin: true,
    links: [
      { href: "/users", label: "user.title", icon: UsersIcon },
      { href: "/permissions", label: "role.permissions", icon: ShieldCheckIcon },
    ],
  },
] as const;
