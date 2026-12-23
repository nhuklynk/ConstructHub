import { Injectable } from "@nestjs/common";
import { AuditService, type AuthUser, PrismaService, toDay } from "@constructhub/service-kit";
import { type CreateProjectDto, memberSelect, type UpdateProjectDto } from "./projects.model";

@Injectable()
export class ProjectsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  /** Projects the user belongs to. Admins see every project. */
  async list(user: AuthUser) {
    const projects = await this.prisma.project.findMany({
      where: { removedAt: null, ...(user.isAdmin ? {} : { members: { some: { userId: user.id } } }) },
      include: { _count: { select: { contracts: true } } },
      orderBy: { createdAt: "desc" },
    });
    return projects.map(({ _count, ...p }) => ({ ...p, contractCount: _count.contracts }));
  }

  create(actor: AuthUser, body: CreateProjectDto) {
    const { memberId, startDate, endDate, ...rest } = body;
    return this.prisma.$transaction(async (tx) => {
      const project = await tx.project.create({
        data: {
          ...rest,
          startDate: toDay(startDate),
          endDate: toDay(endDate),
          members: memberId ? { create: { userId: memberId } } : undefined,
        },
      });
      await this.audit.record(tx, {
        actorId: actor.id,
        projectId: project.id,
        action: "CREATE",
        entity: "Project",
        entityId: project.id,
        after: { ...project, memberId },
      });
      return project;
    });
  }

  get(projectId: string) {
    return this.prisma.project.findUniqueOrThrow({
      where: { id: projectId },
      include: { members: { select: memberSelect, orderBy: { user: { name: "asc" } } } },
    });
  }

  update(actor: AuthUser, projectId: string, body: UpdateProjectDto) {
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

  /** Marks the project as deleted. Its contracts, files and audit log stay in the database. */
  remove(actor: AuthUser, projectId: string) {
    return this.prisma.$transaction(async (tx) => {
      const before = await tx.project.findUniqueOrThrow({ where: { id: projectId } });
      const after = await tx.project.update({
        where: { id: projectId, removedAt: null },
        data: { removedAt: new Date(), removedBy: actor.id },
      });
      await this.audit.record(tx, { actorId: actor.id, projectId, action: "DELETE", entity: "Project", entityId: projectId, before, after });
      return { ok: true };
    });
  }

  /** Adds a member; what they may do comes from their own role. Adding one twice changes nothing. */
  addMember(actor: AuthUser, projectId: string, userId: string) {
    return this.prisma.$transaction(async (tx) => {
      const where = { projectId_userId: { projectId, userId } };
      const existing = await tx.projectMember.findUnique({ where, select: memberSelect });
      if (existing) return existing;
      const member = await tx.projectMember.create({ data: { projectId, userId }, select: memberSelect });
      await this.audit.record(tx, { actorId: actor.id, projectId, action: "CREATE", entity: "ProjectMember", entityId: userId, after: { userId } });
      return member;
    });
  }

  /** Membership is access control, not business data, so removing it is a real delete (audited). */
  removeMember(actor: AuthUser, projectId: string, userId: string) {
    return this.prisma.$transaction(async (tx) => {
      const before = await tx.projectMember.delete({ where: { projectId_userId: { projectId, userId } } });
      await this.audit.record(tx, { actorId: actor.id, projectId, action: "DELETE", entity: "ProjectMember", entityId: userId, before });
      return { ok: true };
    });
  }
}
