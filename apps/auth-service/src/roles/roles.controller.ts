import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post, UseGuards } from "@nestjs/common";
import { AdminGuard, type AuthUser, CurrentUser } from "@constructhub/service-kit";
import { CreateRoleDto, UpdateRoleDto } from "./roles.model";
import { RolesService } from "./roles.service";

@Controller("roles")
@UseGuards(AdminGuard)
export class RolesController {
  constructor(private readonly roles: RolesService) {}

  @Get()
  list() {
    return this.roles.list();
  }

  @Post()
  create(@CurrentUser() actor: AuthUser, @Body() body: CreateRoleDto) {
    return this.roles.create(actor, body);
  }

  @Patch(":roleId")
  update(@CurrentUser() actor: AuthUser, @Param("roleId", ParseUUIDPipe) roleId: string, @Body() body: UpdateRoleDto) {
    return this.roles.update(actor, roleId, body);
  }

  @Delete(":roleId")
  remove(@CurrentUser() actor: AuthUser, @Param("roleId", ParseUUIDPipe) roleId: string) {
    return this.roles.remove(actor, roleId);
  }
}
