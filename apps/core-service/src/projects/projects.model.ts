import { OmitType, PartialType } from "@nestjs/mapped-types";
import { IsEnum, IsOptional, IsString, IsUUID, Matches, MaxLength, MinLength } from "class-validator";
import { IsDay, StructureType, WorkType } from "@constructhub/service-kit";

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

  /** First member. Defaults to nobody; admins can always manage. */
  @IsOptional()
  @IsUUID()
  memberId?: string;
}

export class UpdateProjectDto extends PartialType(OmitType(CreateProjectDto, ["memberId"] as const)) {}

/** What the API returns about a project member. */
export const memberSelect = { user: { select: { id: true, name: true, email: true, isAdmin: true, role: { select: { name: true } } } } } as const;
