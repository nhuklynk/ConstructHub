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
import type { ProjectRole } from "../generated/prisma/client";
import type { AuthUser } from "./current-user";

const PROJECT_ROLES = "projectRoles";

/**
 * Roles allowed on a route under /projects/:projectId. No argument means any
 * member may read. System admins pass every check.
 */
export const ProjectRoles = (...roles: ProjectRole[]) => SetMetadata(PROJECT_ROLES, roles);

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

    const allowed = this.reflector.getAllAndOverride<ProjectRole[]>(PROJECT_ROLES, [
      context.getHandler(),
      context.getClass(),
    ]) ?? [];

    if (user.isAdmin) {
      const exists = await this.prisma.project.count({ where: { id: projectId } });
      if (!exists) throw new NotFoundException();
      return true;
    }

    const membership = await this.prisma.projectMember.findUnique({
      where: { projectId_userId: { projectId, userId: user.id } },
    });
    // Non-members get 404 so project ids cannot be probed.
    if (!membership) throw new NotFoundException();
    if (allowed.length > 0 && !allowed.includes(membership.role)) throw new ForbiddenException();
    return true;
  }
}
