import { Module } from "@nestjs/common";
import { KitModule } from "@constructhub/service-kit";
import { DossierModule } from "./dossier/dossier.module";

@Module({ imports: [KitModule, DossierModule] })
export class AppModule {}
