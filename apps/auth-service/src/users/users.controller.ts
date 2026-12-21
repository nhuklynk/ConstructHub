import { Body, Controller, Get, Post, UseGuards } from "@nestjs/common";
import { AdminGuard, AuditService, type AuthUser, CurrentUser, hashPassword, PrismaService } from "@constructhub/service-kit";
import { CreateUserDto } from "./users.dto";

const publicFields = { id: true, email: true, name: true, isAdmin: true, active: true } as const;

@Controller("users")
export class UsersController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  /** Directory of active users, used to pick project members. */
  @Get()
  list() {
    return this.prisma.user.findMany({ where: { active: true }, select: publicFields, orderBy: { name: "asc" } });
  }

  @Post()
  @UseGuards(AdminGuard)
  async create(@CurrentUser() actor: AuthUser, @Body() body: CreateUserDto) {
    const passwordHash = await hashPassword(body.password);
    return this.prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: { email: body.email.toLowerCase(), name: body.name, passwordHash, isAdmin: body.isAdmin ?? false },
        select: publicFields,
      });
      await this.audit.record(tx, { actorId: actor.id, action: "CREATE", entity: "User", entityId: user.id, after: user });
      return user;
    });
  }
}
