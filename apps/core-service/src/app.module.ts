import { Module } from "@nestjs/common";
import { KitModule } from "@constructhub/service-kit";
import { ProjectsModule } from "./projects/projects.module";
import { ContractsModule } from "./contracts/contracts.module";

@Module({ imports: [KitModule, ProjectsModule, ContractsModule] })
export class AppModule {}
