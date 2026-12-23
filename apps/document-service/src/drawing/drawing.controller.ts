import { BadRequestException, Controller, Post, UploadedFile, UseInterceptors } from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { type AuthUser, CurrentUser } from "@constructhub/service-kit";
import { DrawingService } from "./drawing.service";

/** For any signed-in user. */
@Controller("drawings")
export class DrawingController {
  constructor(private readonly drawings: DrawingService) {}

  @Post("check")
  @UseInterceptors(FileInterceptor("file", { limits: { fileSize: 20 * 1024 * 1024 } }))
  check(@CurrentUser() user: AuthUser, @UploadedFile() file?: Express.Multer.File) {
    if (!file) throw new BadRequestException("Chưa chọn file.");
    return this.drawings.check(user, file);
  }
}
