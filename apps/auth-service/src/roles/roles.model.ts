import { PartialType } from "@nestjs/mapped-types";
import { ArrayUnique, IsArray, IsEnum, IsString, Matches, MaxLength } from "class-validator";
import { Permission } from "@constructhub/service-kit";

export class CreateRoleDto {
  @IsString()
  @Matches(/\S/, { message: "Nhập tên vai trò." })
  @MaxLength(100)
  name!: string;

  @IsArray()
  @ArrayUnique()
  @IsEnum(Permission, { each: true })
  permissions!: Permission[];
}

export class UpdateRoleDto extends PartialType(CreateRoleDto) {}
