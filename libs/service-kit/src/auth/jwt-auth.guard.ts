import { type CanActivate, type ExecutionContext, Injectable, UnauthorizedException } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { JwtService } from "@nestjs/jwt";
import { PrismaService } from "../common/prisma.service";
import { Permission } from "../generated/prisma/client";
import type { AuthUser } from "./current-user";
import { IS_PUBLIC } from "./public.decorator";

/** Global guard: every route needs a valid Bearer token from an active user. */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwt: JwtService,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext) {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC, [context.getHandler(), context.getClass()]);
    if (isPublic) return true;

    const request = context.switchToHttp().getRequest();
    const [scheme, token] = String(request.headers.authorization ?? "").split(" ");
    if (scheme !== "Bearer" || !token) throw new UnauthorizedException();

    let claims: { sub: string; iat: number };
    try {
      claims = await this.jwt.verifyAsync(token);
    } catch {
      throw new UnauthorizedException();
    }

    const user = await this.prisma.user.findUnique({ where: { id: claims.sub }, include: { role: true } });
    if (!user?.active) throw new UnauthorizedException();
    // iat is in whole seconds, so the token issued right after the change must still pass.
    if (user.passwordChangedAt && claims.iat < Math.floor(user.passwordChangedAt.getTime() / 1000)) throw new UnauthorizedException();
    const { id, email, name, isAdmin, role } = user;
    request.user = { id, email, name, isAdmin, permissions: isAdmin ? Object.values(Permission) : role.permissions } satisfies AuthUser;
    return true;
  }
}
