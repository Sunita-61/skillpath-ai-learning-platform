import {
  IsArray,
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { Role } from '@prisma/client';

export class UpdateProfileDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  bio?: string;

  @IsOptional()
  @IsString()
  avatarUrl?: string;
}

export class UserSkillInputDto {
  @IsString()
  skillId: string;

  @IsInt()
  @Min(1)
  @Max(5)
  proficiency: number;
}

export class UpdateUserSkillsDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => UserSkillInputDto)
  skills: UserSkillInputDto[];
}

export class CreateSkillDto {
  @IsString()
  name: string;

  @IsString()
  category: string;
}

export class UpdateUserRoleDto {
  @IsEnum(Role)
  role: Role;
}
