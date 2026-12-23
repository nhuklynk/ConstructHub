import { IsBoolean, IsEmail, IsOptional, IsString, IsUUID, MinLength } from "class-validator";

export class UpdateUserDto {
  @IsOptional()
  @IsUUID()
  roleId?: string;

  @IsOptional()
  @IsBoolean()
  active?: boolean;

  @IsOptional()
  @IsBoolean()
  isAdmin?: boolean;
}

export class ResetPasswordDto {
  @IsString()
  @MinLength(8)
  password!: string;
}

export class CreateUserDto {
  @IsEmail()
  email!: string;

  @IsString()
  @MinLength(1)
  name!: string;

  @IsString()
  @MinLength(8)
  password!: string;

  @IsUUID()
  roleId!: string;

  @IsOptional()
  @IsBoolean()
  isAdmin?: boolean;
}

/** What the API returns about an account; never the password hash. */
export const publicFields = { id: true, email: true, name: true, isAdmin: true, active: true, pending: true, role: { select: { id: true, name: true } } } as const;
