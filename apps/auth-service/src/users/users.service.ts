import { BadRequestException, Injectable } from "@nestjs/common";
import { AuditService, type AuthUser, hashPassword, PrismaService } from "@constructhub/service-kit";
import { clearAttempts } from "../auth/password-attempts";
import { type CreateUserDto, publicFields, type UpdateUserDto } from "./users.model";

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  /** Directory of active users, used to pick project members. */
  list() {
    return this.prisma.user.findMany({ where: { active: true }, select: publicFields, orderBy: { name: "asc" } });
  }

  /** Every account, those waiting for approval first, for the admin page. */
  listAll() {
    return this.prisma.user.findMany({ select: publicFields, orderBy: [{ pending: "desc" }, { name: "asc" }] });
  }

  /** Approves, locks or unlocks an account, or changes its role or admin right. Takes effect on the user's next request. */
  update(actor: AuthUser, userId: string, body: UpdateUserDto) {
    // Also keeps at least one working admin: the one making the change.
    if (userId === actor.id) throw new BadRequestException("Không thể tự khóa hoặc tự đổi quyền của chính mình.");
    return this.prisma.$transaction(async (tx) => {
      const before = await tx.user.findUniqueOrThrow({ where: { id: userId }, select: publicFields });
      const data = body.active === undefined ? body : { ...body, pending: false }; // approving or locking settles the request
      const after = await tx.user.update({ where: { id: userId }, data, select: publicFields });
      await this.audit.record(tx, { actorId: actor.id, action: "UPDATE", entity: "User", entityId: userId, before, after });
      return after;
    });
  }

  resetPassword(actor: AuthUser, userId: string, password: string) {
    // Their own needs the current password, so a stolen session cannot take the account over.
    if (userId === actor.id) throw new BadRequestException("Hãy đổi mật khẩu của chính mình ở menu tài khoản.");
    return this.setPassword(actor, userId, password);
  }

  /** Also ends every session the account has. The audit entry says when, never the hash. */
  async setPassword(actor: AuthUser, userId: string, password: string) {
    const passwordHash = await hashPassword(password);
    const { email } = await this.prisma.$transaction(async (tx) => {
      const select = { email: true, passwordChangedAt: true };
      const before = await tx.user.findUniqueOrThrow({ where: { id: userId }, select });
      const after = await tx.user.update({ where: { id: userId }, data: { passwordHash, passwordChangedAt: new Date() }, select });
      await this.audit.record(tx, { actorId: actor.id, action: "UPDATE", entity: "User", entityId: userId, before, after });
      return after;
    });
    clearAttempts(email);
    return { ok: true };
  }

  async create(actor: AuthUser, body: CreateUserDto) {
    const passwordHash = await hashPassword(body.password);
    return this.prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: { email: body.email.toLowerCase(), name: body.name, passwordHash, isAdmin: body.isAdmin ?? false, roleId: body.roleId },
        select: publicFields,
      });
      await this.audit.record(tx, { actorId: actor.id, action: "CREATE", entity: "User", entityId: user.id, after: user });
      return user;
    });
  }
}
