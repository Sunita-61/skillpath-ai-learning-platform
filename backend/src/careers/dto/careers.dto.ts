import { IsArray, IsInt, IsOptional, IsString, Max, Min, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

export class CareerSkillInputDto {
  @IsString()
  skillId: string;

  @IsInt()
  @Min(1)
  @Max(5)
  requiredLevel: number;

  @IsOptional()
  @IsString()
  importance?: string; // CORE | RECOMMENDED
}

export class CreateCareerPathDto {
  @IsString()
  title: string;

  @IsString()
  description: string;

  @IsOptional()
  @IsString()
  averageSalary?: string;

  @IsOptional()
  @IsString()
  demandLevel?: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CareerSkillInputDto)
  requiredSkills: CareerSkillInputDto[];
}

export class SelectCareerGoalDto {
  @IsString()
  careerPathId: string;
}
