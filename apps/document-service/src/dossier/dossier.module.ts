import { Module } from "@nestjs/common";
import { DossierController } from "./dossier.controller";
import { Extractor } from "./extractor";

@Module({ controllers: [DossierController], providers: [Extractor] })
export class DossierModule {}
