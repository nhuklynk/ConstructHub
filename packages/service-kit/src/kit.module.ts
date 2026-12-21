import { Global, Module } from "@nestjs/common";
import { APP_GUARD } from "@nestjs/core";
import { JwtModule } from "@nestjs/jwt";
import { JwtAuthGuard } from "./auth/jwt-auth.guard";
import { ProjectAccessGuard } from "./auth/project-access.guard";
import { AuditService } from "./common/audit.service";
import { PrismaService } from "./common/prisma.service";
import { HealthController } from "./health.controller";

/**
 * Imported once by each service's AppModule. Every service checks the token itself
 * with the shared JWT_SECRET and reads project roles from the shared database, so
 * no service calls another to authorize a request.
 */
@Global()
@Module({
  imports: [
    JwtModule.registerAsync({
      useFactory: () => {
        const secret = process.env.JWT_SECRET;
        if (!secret) throw new Error("JWT_SECRET is not set");
        return { secret, signOptions: { expiresIn: "12h" } };
      },
    }),
  ],
  controllers: [HealthController],
  providers: [PrismaService, AuditService, ProjectAccessGuard, { provide: APP_GUARD, useClass: JwtAuthGuard }],
  exports: [JwtModule, PrismaService, AuditService, ProjectAccessGuard],
})
export class KitModule {}
