import { createParamDecorator, type ExecutionContext } from "@nestjs/common";

import type { Permission } from "../generated/prisma/client";

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  isAdmin: boolean;
  /** From the user's role; all of them for an admin. They apply only in projects the user can open. */
  permissions: Permission[];
}

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthUser => ctx.switchToHttp().getRequest().user,
);
