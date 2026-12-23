import { BadRequestException, Injectable } from "@nestjs/common";
import { AuditService, type AuthUser, PrismaService, toDay } from "@constructhub/service-kit";
import type { ContractTermsDto, CreateContractDto, UpdateContractDto } from "./contracts.model";

/** Contracts always live under a project; every query filters by projectId so ids cannot cross projects. */
@Injectable()
export class ContractsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  list(projectId: string) {
    return this.prisma.contract.findMany({ where: { projectId }, orderBy: { signedDate: "asc" } });
  }

  create(actor: AuthUser, projectId: string, body: CreateContractDto) {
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

  get(projectId: string, contractId: string) {
    return this.prisma.contract.findFirstOrThrow({
      where: { id: contractId, projectId },
      include: { terms: { orderBy: { effectiveFrom: "asc" } } },
    });
  }

  update(actor: AuthUser, projectId: string, contractId: string, body: UpdateContractDto) {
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
  addTerms(actor: AuthUser, projectId: string, contractId: string, body: ContractTermsDto) {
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
