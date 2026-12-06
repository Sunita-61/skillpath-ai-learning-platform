import { Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { EnrollmentsService } from './enrollments.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { AuthUser, CurrentUser } from '../common/decorators/current-user.decorator';

@ApiTags('Enrollments & Progress')
@Controller('enrollments')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class EnrollmentsController {
  constructor(private enrollmentsService: EnrollmentsService) {}

  @Post(':courseId')
  enroll(@Param('courseId') courseId: string, @CurrentUser() user: AuthUser) {
    return this.enrollmentsService.enroll(user.id, courseId);
  }

  @Get('my')
  getMyEnrollments(@CurrentUser() user: AuthUser) {
    return this.enrollmentsService.getMyEnrollments(user.id);
  }

  @Get(':courseId/progress')
  getProgress(@Param('courseId') courseId: string, @CurrentUser() user: AuthUser) {
    return this.enrollmentsService.getCourseProgress(user.id, courseId);
  }

  @Post(':courseId/lessons/:lessonId/toggle')
  toggleLesson(
    @Param('courseId') courseId: string,
    @Param('lessonId') lessonId: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.enrollmentsService.toggleLessonCompletion(user.id, courseId, lessonId);
  }
}
