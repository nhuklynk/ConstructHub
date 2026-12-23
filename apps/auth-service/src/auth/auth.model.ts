import { IsString, MaxLength, MinLength } from "class-validator";

export class LoginDto {
  /** Email, or a plain username such as the local "admin". */
  @IsString()
  @MinLength(1)
  @MaxLength(254)
  email!: string;

  @IsString()
  @MinLength(1)
  password!: string;
}

export class ChangePasswordDto {
  @IsString()
  @MinLength(1)
  currentPassword!: string;

  @IsString()
  @MinLength(8)
  newPassword!: string;
}

export class GoogleUrlDto {
  @IsString()
  @MinLength(1)
  state!: string;
}

export class GoogleLoginDto {
  /** One-time authorization code from Google's redirect. */
  @IsString()
  @MinLength(1)
  code!: string;
}
