import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { RecommendationsService } from './recommendations.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { AuthUser, CurrentUser } from '../common/decorators/current-user.decorator';

@ApiTags('AI Recommendations')
@Controller('recommendations')
export class RecommendationsController {
  constructor(private recommendationsService: RecommendationsService) {}

  private parseLimit(raw?: string, fallback = 6, max = 20): number {
    if (!raw) return fallback;
    const n = Number.parseInt(raw, 10);
    if (!Number.isFinite(n)) return fallback;
    return Math.min(max, Math.max(1, n));
  }

  @Get('personalized')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  getPersonalized(@CurrentUser() user: AuthUser, @Query('limit') limit?: string) {
    return this.recommendationsService.getPersonalized(
      user.id,
      'personalized',
      this.parseLimit(limit, 6, 20),
    );
  }

  @Get('content-based')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  getContentBased(@CurrentUser() user: AuthUser, @Query('limit') limit?: string) {
    return this.recommendationsService.getPersonalized(
      user.id,
      'content-based',
      this.parseLimit(limit, 6, 20),
    );
  }

  @Get('collaborative')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  getCollaborative(@CurrentUser() user: AuthUser, @Query('limit') limit?: string) {
    return this.recommendationsService.getPersonalized(
      user.id,
      'collaborative',
      this.parseLimit(limit, 6, 20),
    );
  }

  @Get('similar/:courseId')
  getSimilar(@Param('courseId') courseId: string, @Query('limit') limit?: string) {
    return this.recommendationsService.getSimilarCourses(
      courseId,
      this.parseLimit(limit, 4, 20),
    );
  }

  @Get('trending')
  getTrending(@Query('limit') limit?: string) {
    return this.recommendationsService.getTrending(this.parseLimit(limit, 6, 20));
  }
}
