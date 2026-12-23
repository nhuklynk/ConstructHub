// Loads .env before any service module reads process.env.
import "./env";

export { bootstrap, configureApp } from "./app.setup";
export { KitModule } from "./kit.module";
export { AdminGuard } from "./auth/admin.guard";
export { type AuthUser, CurrentUser } from "./auth/current-user";
export { hashPassword, verifyPassword } from "./auth/password";
export { ProjectAccessGuard, ProjectPermission } from "./auth/project-access.guard";
export { Public } from "./auth/public.decorator";
export { AuditService } from "./common/audit.service";
export { deleteTemp, openFile, readStoredFile, readTemp, saveFile, saveTemp, tempSize, uploadUrl } from "./common/file-store";
export { PrismaService, type Tx } from "./common/prisma.service";
export * from "./common/validators";
export { Prisma } from "./generated/prisma/client";
export * from "./generated/prisma/enums";
