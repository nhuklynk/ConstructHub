import { SetMetadata } from "@nestjs/common";

export const IS_PUBLIC = "isPublic";
/** Skips the JWT guard. Only for login and health. */
export const Public = () => SetMetadata(IS_PUBLIC, true);
