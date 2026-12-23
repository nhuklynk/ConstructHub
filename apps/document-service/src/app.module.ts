import { Module } from "@nestjs/common";
import { KitModule } from "@constructhub/service-kit";
import { ChecksModule } from "./checks/checks.module";
import { DossierModule } from "./dossier/dossier.module";
import { DrawingModule } from "./drawing/drawing.module";

@Module({ imports: [KitModule, DossierModule, DrawingModule, ChecksModule] })
export class AppModule {}
