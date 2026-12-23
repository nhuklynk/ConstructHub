import { randomUUID } from "node:crypto";
import { BadRequestException, ForbiddenException, Injectable, UnauthorizedException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { AuditService, type AuthUser, hashPassword, PrismaService, verifyPassword } from "@constructhub/service-kit";
import { publicFields } from "../users/users.model";
import { UsersService } from "../users/users.service";
import type { ChangePasswordDto, LoginDto } from "./auth.model";
import { googleAuthUrl, googleIdToken } from "./google";
import { clearAttempts, countAttempt } from "./password-attempts";

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly audit: AuditService,
    private readonly users: UsersService,
  ) {}

  async login({ email: typed, password }: LoginDto) {
    const email = typed.toLowerCase();
    countAttempt(email);
    const user = await this.prisma.user.findUnique({ where: { email } });
    const ok = user?.active && (await verifyPassword(password, user.passwordHash));
    if (!user || !ok) throw new UnauthorizedException("Email hoặc mật khẩu không đúng.");

    clearAttempts(email);
    return this.session(user);
  }

  /** Signs every other session out; the caller goes on with the token returned here. */
  async changePassword(actor: AuthUser, { currentPassword, newPassword }: ChangePasswordDto) {
    countAttempt(actor.email);
    const { passwordHash } = await this.prisma.user.findUniqueOrThrow({ where: { id: actor.id } });
    // Not 401: the web app takes that as signed out.
    if (!(await verifyPassword(currentPassword, passwordHash))) throw new BadRequestException("Mật khẩu hiện tại không đúng.");
    await this.users.setPassword(actor, actor.id, newPassword);
    return this.session(actor);
  }

  googleUrl(state: string) {
    return { url: googleAuthUrl(state) };
  }

  /** Signs in by Google email. An unknown email gets a view-only account that an admin must approve first. */
  async google(code: string) {
    // No signature check needed: the token comes straight from Google over TLS, not through the browser.
    const claims = this.jwt.decode<{ email?: string; email_verified?: boolean; name?: string } | null>(await googleIdToken(code));
    if (!claims?.email || claims.email_verified !== true) throw new UnauthorizedException("Email Google chưa được xác minh.");

    const email = claims.email.toLowerCase();
    const user = (await this.prisma.user.findUnique({ where: { email } })) ?? (await this.register(email, claims.name || email));
    if (user.pending) throw new ForbiddenException({ statusCode: 403, message: "Tài khoản đang chờ quản trị viên duyệt.", pending: true });
    if (!user.active) throw new ForbiddenException("Tài khoản này đã bị khóa.");
    return this.session(user);
  }

  private async register(email: string, name: string) {
    // Nobody knows this password, so the account can only sign in with Google.
    const passwordHash = await hashPassword(randomUUID());
    return this.prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: { email, name, passwordHash, active: false, pending: true, role: { connect: { code: "VIEWER" } } },
        select: publicFields,
      });
      await this.audit.record(tx, { actorId: user.id, action: "CREATE", entity: "User", entityId: user.id, after: user });
      return user;
    });
  }

  private async session({ id, email, name, isAdmin }: Omit<AuthUser, "permissions">) {
    return { accessToken: await this.jwt.signAsync({ sub: id }), user: { id, email, name, isAdmin } };
  }
}
