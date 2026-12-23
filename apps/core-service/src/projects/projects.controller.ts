import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post, Put, UseGuards } from "@nestjs/common";
import { AdminGuard, type AuthUser, CurrentUser, ProjectAccessGuard, ProjectPermission } from "@constructhub/service-kit";
import { CreateProjectDto, UpdateProjectDto } from "./projects.model";
import { ProjectsService } from "./projects.service";

@Controller("projects")
export class ProjectsController {
  constructor(private readonly projects: ProjectsService) {}

  @Get()
  list(@CurrentUser() user: AuthUser) {
    return this.projects.list(user);
  }

  /** Spec section 4 lets project managers create projects; in the MVP only admins do, then add members. */
  @Post()
  @UseGuards(AdminGuard)
  create(@CurrentUser() actor: AuthUser, @Body() body: CreateProjectDto) {
    return this.projects.create(actor, body);
  }

  @Get(":projectId")
  @UseGuards(ProjectAccessGuard)
  get(@Param("projectId", ParseUUIDPipe) projectId: string) {
    return this.projects.get(projectId);
  }

  @Patch(":projectId")
  @UseGuards(ProjectAccessGuard)
  @ProjectPermission("PROJECT_EDIT")
  update(
    @CurrentUser() actor: AuthUser,
    @Param("projectId", ParseUUIDPipe) projectId: string,
    @Body() body: UpdateProjectDto,
  ) {
    return this.projects.update(actor, projectId, body);
  }

  @Delete(":projectId")
  @UseGuards(ProjectAccessGuard)
  @ProjectPermission("PROJECT_DELETE")
  remove(@CurrentUser() actor: AuthUser, @Param("projectId", ParseUUIDPipe) projectId: string) {
    return this.projects.remove(actor, projectId);
  }

  @Put(":projectId/members/:userId")
  @UseGuards(ProjectAccessGuard)
  @ProjectPermission("MEMBER_MANAGE")
  addMember(
    @CurrentUser() actor: AuthUser,
    @Param("projectId", ParseUUIDPipe) projectId: string,
    @Param("userId", ParseUUIDPipe) userId: string,
  ) {
    return this.projects.addMember(actor, projectId, userId);
  }

  @Delete(":projectId/members/:userId")
  @UseGuards(ProjectAccessGuard)
  @ProjectPermission("MEMBER_MANAGE")
  removeMember(
    @CurrentUser() actor: AuthUser,
    @Param("projectId", ParseUUIDPipe) projectId: string,
    @Param("userId", ParseUUIDPipe) userId: string,
  ) {
    return this.projects.removeMember(actor, projectId, userId);
  }
}
