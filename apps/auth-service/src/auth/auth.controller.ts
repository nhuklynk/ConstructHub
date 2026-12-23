import { Body, Controller, Get, HttpCode, Post, Query } from "@nestjs/common";
import { type AuthUser, CurrentUser, Public } from "@constructhub/service-kit";
import { ChangePasswordDto, GoogleLoginDto, GoogleUrlDto, LoginDto } from "./auth.model";
import { AuthService } from "./auth.service";

@Controller("auth")
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public()
  @Post("login")
  @HttpCode(200)
  login(@Body() body: LoginDto) {
    return this.auth.login(body);
  }

  @Public()
  @Get("google")
  googleUrl(@Query() query: GoogleUrlDto) {
    return this.auth.googleUrl(query.state);
  }

  @Public()
  @Post("google")
  @HttpCode(200)
  google(@Body() body: GoogleLoginDto) {
    return this.auth.google(body.code);
  }

  @Post("password")
  @HttpCode(200)
  changePassword(@CurrentUser() user: AuthUser, @Body() body: ChangePasswordDto) {
    return this.auth.changePassword(user, body);
  }

  @Get("me")
  me(@CurrentUser() user: AuthUser) {
    return user;
  }
}
