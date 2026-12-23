import { LlmModule } from "@constructhub/llm";
import { Module } from "@nestjs/common";
import { DossierModule } from "../dossier/dossier.module";
import { DrawingController } from "./drawing.controller";
import { DrawingService } from "./drawing.service";

@Module({ imports: [DossierModule, LlmModule], controllers: [DrawingController], providers: [DrawingService] })
export class DrawingModule {}
