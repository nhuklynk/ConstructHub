import { IsString, MinLength } from "class-validator";

export class LoginDto {
  /** Email, or a plain username such as the local "admin". */
  @IsString()
  @MinLength(1)
  email!: string;

  @IsString()
  @MinLength(1)
  password!: string;
}
