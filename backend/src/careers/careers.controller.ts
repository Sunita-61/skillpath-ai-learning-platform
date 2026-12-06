import { Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { CareersService } from './careers.service';
import { CreateCareerPathDto, SelectCareerGoalDto } from './dto/careers.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { AuthUser, CurrentUser } from '../common/decorators/current-user.decorator';

@ApiTags('Careers & Skill-Gap Analysis')
@Controller('careers')
export class CareersController {
  constructor(private careersService: CareersService) {}

  @Get()
  listCareers() {
    return this.careersService.listCareers();
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @ApiBearerAuth()
  createCareer(@Body() dto: CreateCareerPathDto) {
    return this.careersService.createCareer(dto);
  }

  @Post('select')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  selectCareer(@CurrentUser() user: AuthUser, @Body() dto: SelectCareerGoalDto) {
    return this.careersService.selectCareerGoal(user.id, dto.careerPathId);
  }

  @Get('skill-gap')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  getSkillGap(@CurrentUser() user: AuthUser, @Query('careerId') careerId?: string) {
    return this.careersService.getSkillGapAnalysis(user.id, careerId);
  }
}
