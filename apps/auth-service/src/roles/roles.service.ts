import { BadRequestException, ConflictException, Injectable } from "@nestjs/common";
import { AuditService, type AuthUser, PrismaService } from "@constructhub/service-kit";
import type { CreateRoleDto, UpdateRoleDto } from "./roles.model";

/** Roles and the permissions each one holds. The default ones (with a code) keep their name and cannot be deleted. */
@Injectable()
export class RolesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async list() {
    const roles = await this.prisma.role.findMany({ include: { _count: { select: { users: true } } }, orderBy: { createdAt: "asc" } });
    return roles.map(({ code, _count, ...role }) => ({ ...role, isDefault: code !== null, userCount: _count.users }));
  }

  create(actor: AuthUser, body: CreateRoleDto) {
    return this.prisma.$transaction(async (tx) => {
      const role = await tx.role.create({ data: { ...body, name: body.name.trim() } });
      await this.audit.record(tx, { actorId: actor.id, action: "CREATE", entity: "Role", entityId: role.id, after: role });
      return role;
    });
  }

  /** Takes effect on the next request of everyone with the role. */
  update(actor: AuthUser, roleId: string, body: UpdateRoleDto) {
    return this.prisma.$transaction(async (tx) => {
      const before = await tx.role.findUniqueOrThrow({ where: { id: roleId } });
      if (before.code && body.name !== undefined) throw new BadRequestException("Không đổi được tên vai trò mặc định.");
      const after = await tx.role.update({ where: { id: roleId }, data: { ...body, name: body.name?.trim() } });
      await this.audit.record(tx, { actorId: actor.id, action: "UPDATE", entity: "Role", entityId: roleId, before, after });
      return after;
    });
  }

  /** A role is access control, not business data, so this is a real delete (audited). */
  remove(actor: AuthUser, roleId: string) {
    return this.prisma.$transaction(async (tx) => {
      const before = await tx.role.findUniqueOrThrow({ where: { id: roleId } });
      if (before.code) throw new BadRequestException("Không xóa được vai trò mặc định.");
      if (await tx.user.count({ where: { roleId } })) throw new ConflictException("Vai trò đang có người dùng. Hãy đổi vai trò của họ trước.");
      await tx.role.delete({ where: { id: roleId } });
      await this.audit.record(tx, { actorId: actor.id, action: "DELETE", entity: "Role", entityId: roleId, before });
      return { ok: true };
    });
  }
}
