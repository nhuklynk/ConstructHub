import {
  type CanActivate,
  type ExecutionContext,
  ForbiddenException,
  Injectable,
  NotFoundException,
  SetMetadata,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { PrismaService } from "../common/prisma.service";
import type { Permission } from "../generated/prisma/client";
import type { AuthUser } from "./current-user";

const PROJECT_PERMISSION = "projectPermission";

/**
 * Permission the user's role needs on a route under /projects/:projectId.
 * Without this decorator any member may call it, so only leave it off reads. System admins pass every check. Deleted projects are 404 for everyone.
 */
export const ProjectPermission = (permission: Permission) => SetMetadata(PROJECT_PERMISSION, permission);

@Injectable()
export class ProjectAccessGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest();
    const user: AuthUser = request.user;
    const projectId: string | undefined = request.params.projectId;
    if (!projectId) throw new Error("ProjectAccessGuard used on a route without :projectId");

    const permission = this.reflector.getAllAndOverride<Permission | undefined>(PROJECT_PERMISSION, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (user.isAdmin) {
      const exists = await this.prisma.project.count({ where: { id: projectId, removedAt: null } });
      if (!exists) throw new NotFoundException();
      return true;
    }

    const membership = await this.prisma.projectMember.findUnique({
      where: { projectId_userId: { projectId, userId: user.id }, project: { removedAt: null } },
    });
    // Non-members get 404 so project ids cannot be probed.
    if (!membership) throw new NotFoundException();
    if (permission && !user.permissions.includes(permission)) throw new ForbiddenException();
    return true;
  }
}
