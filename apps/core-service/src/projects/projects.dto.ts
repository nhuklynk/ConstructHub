import { OmitType, PartialType } from "@nestjs/mapped-types";
import { IsEnum, IsOptional, IsString, IsUUID, Matches, MaxLength, MinLength } from "class-validator";
import { IsDay, ProjectRole, StructureType, WorkType } from "@constructhub/service-kit";

export class CreateProjectDto {
  @Matches(/^[A-Za-z0-9._-]{1,32}$/, { message: "Mã dự án chỉ gồm chữ, số, . _ - (tối đa 32 ký tự)" })
  code!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(300)
  name!: string;

  @IsEnum(StructureType)
  structureType!: StructureType;

  @IsEnum(WorkType)
  workType!: WorkType;

  @IsOptional()
  @IsString()
  fundingSource?: string;

  @IsOptional()
  @IsString()
  location?: string;

  @IsOptional()
  @IsString()
  route?: string;

  @IsOptional()
  @IsDay()
  startDate?: string;

  @IsOptional()
  @IsDay()
  endDate?: string;

  /** First project manager. Defaults to nobody; admins can always manage. */
  @IsOptional()
  @IsUUID()
  managerId?: string;
}

export class UpdateProjectDto extends PartialType(OmitType(CreateProjectDto, ["managerId"] as const)) {}

export class SetMemberDto {
  @IsEnum(ProjectRole)
  role!: ProjectRole;
}
