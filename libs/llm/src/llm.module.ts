import { Module } from "@nestjs/common";
import { LlmService } from "./llm.service";

/** Import it in the NestJS module that needs AI, then inject LlmService. */
@Module({ providers: [LlmService], exports: [LlmService] })
export class LlmModule {}
