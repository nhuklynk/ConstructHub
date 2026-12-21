import { BadRequestException, Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, UseGuards } from "@nestjs/common";
import { AuditService, type AuthUser, CurrentUser, PrismaService, ProjectAccessGuard, ProjectRoles, toDay } from "@constructhub/service-kit";
import { ContractTermsDto, CreateContractDto, UpdateContractDto } from "./contracts.dto";

/** Contracts always live under a project; every query filters by projectId so ids cannot cross projects. */
@Controller("projects/:projectId/contracts")
@UseGuards(ProjectAccessGuard)
export class ContractsController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  @Get()
  list(@Param("projectId", ParseUUIDPipe) projectId: string) {
    return this.prisma.contract.findMany({ where: { projectId }, orderBy: { signedDate: "asc" } });
  }

  @Post()
  @ProjectRoles("MANAGER")
  create(
    @CurrentUser() actor: AuthUser,
    @Param("projectId", ParseUUIDPipe) projectId: string,
    @Body() body: CreateContractDto,
  ) {
    const { terms, signedDate, startDate, endDate, valueExclVat, ...rest } = body;
    if (terms && !signedDate) throw new BadRequestException("Điều khoản thanh toán cần ngày ký hợp đồng.");
    return this.prisma.$transaction(async (tx) => {
      const contract = await tx.contract.create({
        data: {
          ...rest,
          projectId,
          signedDate: toDay(signedDate),
          startDate: toDay(startDate),
          endDate: toDay(endDate),
          valueExclVat: valueExclVat === undefined ? undefined : BigInt(valueExclVat),
          terms: terms && signedDate ? { create: { ...terms, effectiveFrom: toDay(signedDate) } } : undefined,
        },
        include: { terms: true },
      });
      await this.audit.record(tx, { actorId: actor.id, projectId, action: "CREATE", entity: "Contract", entityId: contract.id, after: contract });
      return contract;
    });
  }

  @Get(":contractId")
  get(@Param("projectId", ParseUUIDPipe) projectId: string, @Param("contractId", ParseUUIDPipe) contractId: string) {
    return this.prisma.contract.findFirstOrThrow({
      where: { id: contractId, projectId },
      include: { terms: { orderBy: { effectiveFrom: "asc" } } },
    });
  }

  @Patch(":contractId")
  @ProjectRoles("MANAGER")
  update(
    @CurrentUser() actor: AuthUser,
    @Param("projectId", ParseUUIDPipe) projectId: string,
    @Param("contractId", ParseUUIDPipe) contractId: string,
    @Body() body: UpdateContractDto,
  ) {
    const { signedDate, startDate, endDate, valueExclVat, ...rest } = body;
    return this.prisma.$transaction(async (tx) => {
      const before = await tx.contract.findFirstOrThrow({ where: { id: contractId, projectId } });
      const after = await tx.contract.update({
        where: { id: contractId },
        data: {
          ...rest,
          signedDate: toDay(signedDate),
          startDate: toDay(startDate),
          endDate: toDay(endDate),
          valueExclVat: valueExclVat === undefined ? undefined : BigInt(valueExclVat),
        },
      });
      await this.audit.record(tx, { actorId: actor.id, projectId, action: "UPDATE", entity: "Contract", entityId: contractId, before, after });
      return after;
    });
  }

  /** New effective-dated terms (for example from an addendum). Earlier rows are never edited. */
  @Post(":contractId/terms")
  @ProjectRoles("MANAGER")
  addTerms(
    @CurrentUser() actor: AuthUser,
    @Param("projectId", ParseUUIDPipe) projectId: string,
    @Param("contractId", ParseUUIDPipe) contractId: string,
    @Body() body: ContractTermsDto,
  ) {
    return this.prisma.$transaction(async (tx) => {
      await tx.contract.findFirstOrThrow({ where: { id: contractId, projectId } });
      const terms = await tx.contractTerms.create({
        data: { ...body, contractId, effectiveFrom: toDay(body.effectiveFrom) },
      });
      await this.audit.record(tx, { actorId: actor.id, projectId, action: "CREATE", entity: "ContractTerms", entityId: terms.id, after: terms });
      return terms;
    });
  }
}
