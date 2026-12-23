import { Body, Controller, Get, Param, ParseUUIDPipe, Patch, Post, Put, UseGuards } from "@nestjs/common";
import { AdminGuard, type AuthUser, CurrentUser } from "@constructhub/service-kit";
import { CreateUserDto, ResetPasswordDto, UpdateUserDto } from "./users.model";
import { UsersService } from "./users.service";

@Controller("users")
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get()
  list() {
    return this.users.list();
  }

  @Get("all")
  @UseGuards(AdminGuard)
  listAll() {
    return this.users.listAll();
  }

  @Patch(":userId")
  @UseGuards(AdminGuard)
  update(@CurrentUser() actor: AuthUser, @Param("userId", ParseUUIDPipe) userId: string, @Body() body: UpdateUserDto) {
    return this.users.update(actor, userId, body);
  }

  @Put(":userId/password")
  @UseGuards(AdminGuard)
  resetPassword(@CurrentUser() actor: AuthUser, @Param("userId", ParseUUIDPipe) userId: string, @Body() body: ResetPasswordDto) {
    return this.users.resetPassword(actor, userId, body.password);
  }

  @Post()
  @UseGuards(AdminGuard)
  create(@CurrentUser() actor: AuthUser, @Body() body: CreateUserDto) {
    return this.users.create(actor, body);
  }
}
