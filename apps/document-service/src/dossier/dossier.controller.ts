import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
  Res,
  StreamableFile,
  UseGuards,
} from "@nestjs/common";
import type { Response } from "express";
import { type AuthUser, CurrentUser, ProjectAccessGuard, ProjectPermission } from "@constructhub/service-kit";
import { ConfirmDto, UploadRequestDto } from "./dossier.model";
import { DossierService } from "./dossier.service";
import { IntakeService } from "./intake.service";

// Only these may render in the browser; an uploaded HTML/SVG shown inline would run script on the app's origin.
const PREVIEWABLE = new Set(["application/pdf", "image/png", "image/jpeg", "image/gif", "image/webp"]);

@Controller("projects/:projectId/contracts/:contractId")
@UseGuards(ProjectAccessGuard)
export class DossierController {
  constructor(
    private readonly dossiers: DossierService,
    private readonly intake: IntakeService,
  ) {}

  @Get("dossier")
  dossier(@Param("projectId", ParseUUIDPipe) projectId: string, @Param("contractId", ParseUUIDPipe) contractId: string) {
    return this.dossiers.dossier(projectId, contractId);
  }

  @Get("dossier/validation")
  validation(@Param("projectId", ParseUUIDPipe) projectId: string, @Param("contractId", ParseUUIDPipe) contractId: string) {
    return this.dossiers.validation(projectId, contractId);
  }

  @Post("dossier/review")
  @ProjectPermission("DOCUMENT_UPLOAD")
  review(@Param("projectId", ParseUUIDPipe) projectId: string, @Param("contractId", ParseUUIDPipe) contractId: string) {
    return this.dossiers.review(projectId, contractId);
  }

  /** Upload links; the browser sends the files straight to storage. Spec section 4: everyone but Viewers may upload. */
  @Post("dossier/:itemCode/uploads")
  @ProjectPermission("DOCUMENT_UPLOAD")
  requestUploads(
    @CurrentUser() actor: AuthUser,
    @Param("projectId", ParseUUIDPipe) projectId: string,
    @Param("contractId", ParseUUIDPipe) contractId: string,
    @Param("itemCode") itemCode: string,
    @Body() body: UploadRequestDto,
  ) {
    return this.intake.requestUploads(actor, projectId, contractId, itemCode, body.files);
  }

  @Get("documents/:documentId/file")
  async file(
    @Param("projectId", ParseUUIDPipe) projectId: string,
    @Param("contractId", ParseUUIDPipe) contractId: string,
    @Param("documentId", ParseUUIDPipe) documentId: string,
    @Query("inline") inline?: string,
  ) {
    const { doc, stream } = await this.dossiers.file(projectId, contractId, documentId);
    const mode = inline === "1" && PREVIEWABLE.has(doc.mimeType) ? "inline" : "attachment";
    return new StreamableFile(stream, {
      type: doc.mimeType,
      disposition: `${mode}; filename*=UTF-8''${encodeURIComponent(doc.fileName)}`,
    });
  }

  /** Queues the reading; the result shows up on the document. */
  @Post("documents/:documentId/extract")
  @ProjectPermission("DOCUMENT_UPLOAD")
  extract(
    @CurrentUser() actor: AuthUser,
    @Param("projectId", ParseUUIDPipe) projectId: string,
    @Param("contractId", ParseUUIDPipe) contractId: string,
    @Param("documentId", ParseUUIDPipe) documentId: string,
  ) {
    return this.intake.reread(actor, projectId, contractId, documentId);
  }

  @Post("documents/:documentId/review")
  @ProjectPermission("DOCUMENT_UPLOAD")
  reviewDocument(
    @CurrentUser() actor: AuthUser,
    @Param("projectId", ParseUUIDPipe) projectId: string,
    @Param("contractId", ParseUUIDPipe) contractId: string,
    @Param("documentId", ParseUUIDPipe) documentId: string,
  ) {
    return this.dossiers.reviewDocument(actor, projectId, contractId, documentId);
  }

  @Put("documents/:documentId/metadata")
  @ProjectPermission("DOCUMENT_CONFIRM")
  confirm(
    @CurrentUser() actor: AuthUser,
    @Param("projectId", ParseUUIDPipe) projectId: string,
    @Param("contractId", ParseUUIDPipe) contractId: string,
    @Param("documentId", ParseUUIDPipe) documentId: string,
    @Body() body: ConfirmDto,
  ) {
    return this.dossiers.confirm(actor, projectId, contractId, documentId, body);
  }

  @Delete("documents/:documentId")
  @ProjectPermission("DOCUMENT_REMOVE")
  remove(
    @CurrentUser() actor: AuthUser,
    @Param("projectId", ParseUUIDPipe) projectId: string,
    @Param("contractId", ParseUUIDPipe) contractId: string,
    @Param("documentId", ParseUUIDPipe) documentId: string,
  ) {
    return this.dossiers.remove(actor, projectId, contractId, documentId);
  }

  @Get("dossier.zip")
  async zip(
    @Param("projectId", ParseUUIDPipe) projectId: string,
    @Param("contractId", ParseUUIDPipe) contractId: string,
    @Res() res: Response,
  ) {
    const { fileName, entries } = await this.dossiers.zipEntries(projectId, contractId);
    res.attachment(fileName);
    await this.dossiers.writeZip(entries, res);
  }
}
