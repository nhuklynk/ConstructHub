import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post, Put, UseGuards } from "@nestjs/common";
import { AdminGuard, AuditService, type AuthUser, CurrentUser, PrismaService, ProjectAccessGuard, ProjectRoles, toDay } from "@constructhub/service-kit";
import { CreateProjectDto, SetMemberDto, UpdateProjectDto } from "./projects.dto";

const memberSelect = { role: true, user: { select: { id: true, name: true, email: true } } } as const;

@Controller("projects")
export class ProjectsController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  /** Projects the user belongs to, with their role. Admins see every project. */
  @Get()
  async list(@CurrentUser() user: AuthUser) {
    const projects = await this.prisma.project.findMany({
      where: user.isAdmin ? {} : { members: { some: { userId: user.id } } },
      include: {
        members: { where: { userId: user.id }, select: { role: true } },
        _count: { select: { contracts: true } },
      },
      orderBy: { createdAt: "desc" },
    });
    return projects.map(({ members, _count, ...p }) => ({
      ...p,
      myRole: members[0]?.role ?? null,
      contractCount: _count.contracts,
    }));
  }

  /** Spec section 4 lets project managers create projects; in the MVP only admins do, then assign one. */
  @Post()
  @UseGuards(AdminGuard)
  create(@CurrentUser() actor: AuthUser, @Body() body: CreateProjectDto) {
    const { managerId, startDate, endDate, ...rest } = body;
    return this.prisma.$transaction(async (tx) => {
      const project = await tx.project.create({
        data: {
          ...rest,
          startDate: toDay(startDate),
          endDate: toDay(endDate),
          members: managerId ? { create: { userId: managerId, role: "MANAGER" } } : undefined,
        },
      });
      await this.audit.record(tx, {
        actorId: actor.id,
        projectId: project.id,
        action: "CREATE",
        entity: "Project",
        entityId: project.id,
        after: { ...project, managerId },
      });
      return project;
    });
  }

  @Get(":projectId")
  @UseGuards(ProjectAccessGuard)
  async get(@CurrentUser() user: AuthUser, @Param("projectId", ParseUUIDPipe) projectId: string) {
    const project = await this.prisma.project.findUniqueOrThrow({
      where: { id: projectId },
      include: { members: { select: memberSelect, orderBy: { user: { name: "asc" } } } },
    });
    const myRole = project.members.find((m) => m.user.id === user.id)?.role ?? null;
    return { ...project, myRole };
  }

  @Patch(":projectId")
  @UseGuards(ProjectAccessGuard)
  @ProjectRoles("MANAGER")
  update(
    @CurrentUser() actor: AuthUser,
    @Param("projectId", ParseUUIDPipe) projectId: string,
    @Body() body: UpdateProjectDto,
  ) {
    const { startDate, endDate, ...rest } = body;
    return this.prisma.$transaction(async (tx) => {
      const before = await tx.project.findUniqueOrThrow({ where: { id: projectId } });
      const after = await tx.project.update({
        where: { id: projectId },
        data: { ...rest, startDate: toDay(startDate), endDate: toDay(endDate) },
      });
      await this.audit.record(tx, { actorId: actor.id, projectId, action: "UPDATE", entity: "Project", entityId: projectId, before, after });
      return after;
    });
  }

  @Put(":projectId/members/:userId")
  @UseGuards(ProjectAccessGuard)
  @ProjectRoles("MANAGER")
  setMember(
    @CurrentUser() actor: AuthUser,
    @Param("projectId", ParseUUIDPipe) projectId: string,
    @Param("userId", ParseUUIDPipe) userId: string,
    @Body() body: SetMemberDto,
  ) {
    return this.prisma.$transaction(async (tx) => {
      const where = { projectId_userId: { projectId, userId } };
      const before = await tx.projectMember.findUnique({ where });
      const after = await tx.projectMember.upsert({
        where,
        create: { projectId, userId, role: body.role },
        update: { role: body.role },
        select: memberSelect,
      });
      await this.audit.record(tx, {
        actorId: actor.id,
        projectId,
        action: before ? "UPDATE" : "CREATE",
        entity: "ProjectMember",
        entityId: userId,
        before,
        after: { userId, role: after.role },
      });
      return after;
    });
  }

  /** Membership is access control, not business data, so removing it is a real delete (audited). */
  @Delete(":projectId/members/:userId")
  @UseGuards(ProjectAccessGuard)
  @ProjectRoles("MANAGER")
  removeMember(
    @CurrentUser() actor: AuthUser,
    @Param("projectId", ParseUUIDPipe) projectId: string,
    @Param("userId", ParseUUIDPipe) userId: string,
  ) {
    return this.prisma.$transaction(async (tx) => {
      const before = await tx.projectMember.delete({ where: { projectId_userId: { projectId, userId } } });
      await this.audit.record(tx, { actorId: actor.id, projectId, action: "DELETE", entity: "ProjectMember", entityId: userId, before });
      return { ok: true };
    });
  }
}
