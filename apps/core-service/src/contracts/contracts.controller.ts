import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, UseGuards } from "@nestjs/common";
import { type AuthUser, CurrentUser, ProjectAccessGuard, ProjectPermission } from "@constructhub/service-kit";
import { ContractTermsDto, CreateContractDto, UpdateContractDto } from "./contracts.model";
import { ContractsService } from "./contracts.service";

@Controller("projects/:projectId/contracts")
@UseGuards(ProjectAccessGuard)
export class ContractsController {
  constructor(private readonly contracts: ContractsService) {}

  @Get()
  list(@Param("projectId", ParseUUIDPipe) projectId: string) {
    return this.contracts.list(projectId);
  }

  @Post()
  @ProjectPermission("CONTRACT_EDIT")
  create(
    @CurrentUser() actor: AuthUser,
    @Param("projectId", ParseUUIDPipe) projectId: string,
    @Body() body: CreateContractDto,
  ) {
    return this.contracts.create(actor, projectId, body);
  }

  @Get(":contractId")
  get(@Param("projectId", ParseUUIDPipe) projectId: string, @Param("contractId", ParseUUIDPipe) contractId: string) {
    return this.contracts.get(projectId, contractId);
  }

  @Patch(":contractId")
  @ProjectPermission("CONTRACT_EDIT")
  update(
    @CurrentUser() actor: AuthUser,
    @Param("projectId", ParseUUIDPipe) projectId: string,
    @Param("contractId", ParseUUIDPipe) contractId: string,
    @Body() body: UpdateContractDto,
  ) {
    return this.contracts.update(actor, projectId, contractId, body);
  }

  @Post(":contractId/terms")
  @ProjectPermission("CONTRACT_EDIT")
  addTerms(
    @CurrentUser() actor: AuthUser,
    @Param("projectId", ParseUUIDPipe) projectId: string,
    @Param("contractId", ParseUUIDPipe) contractId: string,
    @Body() body: ContractTermsDto,
  ) {
    return this.contracts.addTerms(actor, projectId, contractId, body);
  }
}
