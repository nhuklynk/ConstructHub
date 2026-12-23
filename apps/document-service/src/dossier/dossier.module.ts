import { LlmModule } from "@constructhub/llm";
import { Module } from "@nestjs/common";
import { DossierController } from "./dossier.controller";
import { DossierQueue } from "./dossier.queue";
import { DossierService } from "./dossier.service";
import { DossierWorker } from "./dossier.worker";
import { Extractor } from "./extractor";
import { IntakeService } from "./intake.service";
import { DocumentParser } from "./parser";
import { Reviewer } from "./reviewer";
import { SandboxController } from "./sandbox.controller";
import { SandboxService } from "./sandbox.service";

@Module({
  imports: [LlmModule],
  controllers: [DossierController, SandboxController],
  providers: [DossierService, IntakeService, DossierQueue, DossierWorker, SandboxService, DocumentParser, Extractor, Reviewer],
  exports: [DocumentParser],
})
export class DossierModule {}
