import { Controller, Get } from "@nestjs/common";
import { type AuthUser, CurrentUser } from "@constructhub/service-kit";
import { ChecksService } from "./checks.service";

@Controller("checks")
export class ChecksController {
  constructor(private readonly checks: ChecksService) {}

  @Get("summary")
  summary(@CurrentUser() user: AuthUser) {
    return this.checks.summary(user);
  }
}
