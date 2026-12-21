import { OmitType, PartialType } from "@nestjs/mapped-types";
import { Type } from "class-transformer";
import { IsEnum, IsInt, IsOptional, IsString, MaxLength, Min, MinLength, ValidateNested } from "class-validator";
import { ContractType, IsDay, IsRate, IsVnd } from "@constructhub/service-kit";

export class ContractTermsDto {
  @IsDay()
  effectiveFrom!: string;

  @IsRate()
  advanceRate!: string;

  @IsRate()
  recoveryRate!: string;

  @IsRate()
  retentionRate!: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  plannedPeriods?: number;

  @IsOptional()
  @IsString()
  note?: string;
}

export class InitialTermsDto extends OmitType(ContractTermsDto, ["effectiveFrom"] as const) {}

export class CreateContractDto {
  @IsString()
  @MinLength(1)
  @MaxLength(100)
  number!: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  title?: string;

  @IsOptional()
  @IsDay()
  signedDate?: string;

  @IsOptional()
  @IsEnum(ContractType)
  type?: ContractType;

  @IsOptional()
  @IsVnd()
  valueExclVat?: string;

  @IsOptional()
  @IsRate()
  vatRate?: string;

  @IsOptional()
  @IsDay()
  startDate?: string;

  @IsOptional()
  @IsDay()
  endDate?: string;

  /** Initial payment terms, effective from signedDate (required with them). */
  @IsOptional()
  @ValidateNested()
  @Type(() => InitialTermsDto)
  terms?: InitialTermsDto;
}

export class UpdateContractDto extends PartialType(OmitType(CreateContractDto, ["terms"] as const)) {}
