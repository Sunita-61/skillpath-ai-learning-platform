import { Body, Controller, Delete, Get, Param, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { QuizzesService } from './quizzes.service';
import { CreateQuizDto, SubmitQuizDto } from './dto/quizzes.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { AuthUser, CurrentUser } from '../common/decorators/current-user.decorator';

@ApiTags('Quizzes')
@Controller('quizzes')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class QuizzesController {
  constructor(private quizzesService: QuizzesService) {}

  @Post('course/:courseId')
  @UseGuards(RolesGuard)
  @Roles(Role.INSTRUCTOR, Role.ADMIN)
  createQuiz(
    @Param('courseId') courseId: string,
    @Body() dto: CreateQuizDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.quizzesService.createQuiz(courseId, dto, user);
  }

  @Delete(':quizId')
  @UseGuards(RolesGuard)
  @Roles(Role.INSTRUCTOR, Role.ADMIN)
  deleteQuiz(@Param('quizId') quizId: string, @CurrentUser() user: AuthUser) {
    return this.quizzesService.deleteQuiz(quizId, user);
  }

  @Get(':quizId')
  getQuiz(@Param('quizId') quizId: string, @CurrentUser() user: AuthUser) {
    return this.quizzesService.getQuiz(quizId, user);
  }

  @Post(':quizId/submit')
  submitQuiz(
    @Param('quizId') quizId: string,
    @Body() dto: SubmitQuizDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.quizzesService.submitQuiz(quizId, user.id, dto);
  }

  @Get(':quizId/attempts')
  getAttempts(@Param('quizId') quizId: string, @CurrentUser() user: AuthUser) {
    return this.quizzesService.getMyAttempts(quizId, user.id);
  }
}
