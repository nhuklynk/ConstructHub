import { BadRequestException, Controller, Get, Post, UploadedFiles, UseInterceptors } from "@nestjs/common";
import { FilesInterceptor } from "@nestjs/platform-express";
import { type AuthUser, CurrentUser } from "@constructhub/service-kit";
import { SandboxService } from "./sandbox.service";

/** Dossier check outside any project, for any signed-in user. */
@Controller("sandbox")
export class SandboxController {
  constructor(private readonly sandbox: SandboxService) {}

  @Get()
  template() {
    return this.sandbox.template();
  }

  @Post("assess")
  @UseInterceptors(FilesInterceptor("files", 20, { limits: { fileSize: 20 * 1024 * 1024 } }))
  assess(@CurrentUser() user: AuthUser, @UploadedFiles() uploads: Express.Multer.File[] = []) {
    if (uploads.length === 0) throw new BadRequestException("Chưa chọn file.");
    return this.sandbox.assess(user, uploads);
  }
}
