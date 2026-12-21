import { Body, Controller, Get, HttpCode, Post, UnauthorizedException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { type AuthUser, CurrentUser, PrismaService, Public, verifyPassword } from "@constructhub/service-kit";
import { LoginDto } from "./auth.dto";

@Controller("auth")
export class AuthController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
  ) {}

  @Public()
  @Post("login")
  @HttpCode(200)
  async login(@Body() body: LoginDto) {
    const user = await this.prisma.user.findUnique({ where: { email: body.email.toLowerCase() } });
    const ok = user?.active && (await verifyPassword(body.password, user.passwordHash));
    if (!user || !ok) throw new UnauthorizedException("Email hoặc mật khẩu không đúng.");

    return {
      accessToken: await this.jwt.signAsync({ sub: user.id }),
      user: { id: user.id, email: user.email, name: user.name, isAdmin: user.isAdmin },
    };
  }

  @Get("me")
  me(@CurrentUser() user: AuthUser) {
    return user;
  }
}
