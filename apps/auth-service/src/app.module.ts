import { Module } from "@nestjs/common";
import { KitModule } from "@constructhub/service-kit";
import { AuthModule } from "./auth/auth.module";
import { RolesModule } from "./roles/roles.module";
import { UsersModule } from "./users/users.module";

@Module({ imports: [KitModule, AuthModule, UsersModule, RolesModule] })
export class AppModule {}
