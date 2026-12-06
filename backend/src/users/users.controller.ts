import { Body, Controller, Get, Param, Patch, Post, Put, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { UsersService } from './users.service';
import {
  CreateSkillDto,
  UpdateProfileDto,
  UpdateUserRoleDto,
  UpdateUserSkillsDto,
} from './dto/users.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { AuthUser, CurrentUser } from '../common/decorators/current-user.decorator';

@ApiTags('Users & Skills')
@Controller()
export class UsersController {
  constructor(private usersService: UsersService) {}

  @Get('skills')
  listSkills() {
    return this.usersService.listSkills();
  }

  @Post('skills')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @ApiBearerAuth()
  createSkill(@Body() dto: CreateSkillDto) {
    return this.usersService.createSkill(dto);
  }

  @Patch('users/me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  updateProfile(@CurrentUser() user: AuthUser, @Body() dto: UpdateProfileDto) {
    return this.usersService.updateProfile(user.id, dto);
  }

  @Put('users/me/skills')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  updateMySkills(@CurrentUser() user: AuthUser, @Body() dto: UpdateUserSkillsDto) {
    return this.usersService.updateUserSkills(user.id, dto);
  }

  @Get('users')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @ApiBearerAuth()
  listUsers() {
    return this.usersService.listUsers();
  }

  @Patch('users/:id/role')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @ApiBearerAuth()
  updateUserRole(
    @Param('id') id: string,
    @Body() dto: UpdateUserRoleDto,
    @CurrentUser() actor: AuthUser,
  ) {
    return this.usersService.updateUserRole(id, dto, actor.id);
  }
}
