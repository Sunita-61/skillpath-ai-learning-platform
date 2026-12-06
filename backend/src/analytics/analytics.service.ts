import { Injectable } from '@nestjs/common';
import { Role } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { RecommendationsService } from '../recommendations/recommendations.service';
import { AuthUser } from '../common/decorators/current-user.decorator';

@Injectable()
export class AnalyticsService {
  constructor(
    private prisma: PrismaService,
    private recommendationsService: RecommendationsService,
  ) {}

  async getStudentAnalytics(userId: string) {
    const [enrollments, quizAttempts, certificates, userSkills] = await Promise.all([
      this.prisma.enrollment.findMany({
        where: { userId },
        include: { course: { select: { title: true, category: true, durationHours: true } } },
      }),
      this.prisma.quizAttempt.findMany({
        where: { userId },
        include: { quiz: { select: { title: true, course: { select: { title: true } } } } },
        orderBy: { attemptedAt: 'asc' },
      }),
      this.prisma.certificate.count({ where: { userId } }),
      this.prisma.userSkill.findMany({
        where: { userId },
        include: { skill: true },
        orderBy: { proficiency: 'desc' },
      }),
    ]);

    const enrolledCount = enrollments.length;
    const completedCount = enrollments.filter((e) => Boolean(e.completedAt)).length;
    const avgProgress =
      enrolledCount > 0
        ? Math.round(
            enrollments.reduce((sum, e) => sum + e.progressPercent, 0) / enrolledCount,
          )
        : 0;

    const estimatedHoursLearned = Number(
      enrollments
        .reduce((sum, e) => sum + (e.course.durationHours * e.progressPercent) / 100, 0)
        .toFixed(1),
    );

    const quizzesPassed = quizAttempts.filter((q) => q.passed).length;
    const avgQuizScore =
      quizAttempts.length > 0
        ? Math.round(
            quizAttempts.reduce((sum, q) => sum + q.score, 0) / quizAttempts.length,
          )
        : 0;

    const categoryMap = new Map<string, { totalProgress: number; count: number }>();
    for (const e of enrollments) {
      const cat = e.course.category;
      const prev = categoryMap.get(cat) || { totalProgress: 0, count: 0 };
      categoryMap.set(cat, {
        totalProgress: prev.totalProgress + e.progressPercent,
        count: prev.count + 1,
      });
    }

    const progressByCategory = Array.from(categoryMap.entries()).map(([category, v]) => ({
      category,
      avgProgress: Math.round(v.totalProgress / v.count),
      courses: v.count,
    }));

    const quizHistory = quizAttempts.slice(-10).map((q) => ({
      quizTitle: q.quiz.title,
      courseTitle: q.quiz.course.title,
      score: q.score,
      passed: q.passed,
      date: q.attemptedAt.toISOString().slice(0, 10),
    }));

    return {
      kpis: {
        enrolledCount,
        completedCount,
        avgProgress,
        estimatedHoursLearned,
        certificatesCount: certificates,
        quizzesPassed,
        avgQuizScore,
        skillsCount: userSkills.length,
      },
      progressByCategory,
      quizHistory,
      topSkills: userSkills.slice(0, 8).map((us) => ({
        name: us.skill.name,
        category: us.skill.category,
        proficiency: us.proficiency,
        source: us.source,
      })),
    };
  }

  async getInstructorAnalytics(user: AuthUser) {
    const where = user.role === Role.ADMIN ? {} : { instructorId: user.id };
    const courses = await this.prisma.course.findMany({
      where,
      include: {
        enrollments: true,
        reviews: true,
        quizzes: { include: { attempts: true } },
      },
    });

    const totalCourses = courses.length;
    const allEnrollments = courses.flatMap((c) => c.enrollments);
    const totalEnrollments = allEnrollments.length;
    const completedEnrollments = allEnrollments.filter((e) => Boolean(e.completedAt)).length;
    const avgCompletionRate =
      totalEnrollments > 0
        ? Math.round((completedEnrollments / totalEnrollments) * 100)
        : 0;

    const allReviews = courses.flatMap((c) => c.reviews);
    const avgRating =
      allReviews.length > 0
        ? Number(
            (allReviews.reduce((s, r) => s + r.rating, 0) / allReviews.length).toFixed(1),
          )
        : 0;

    const courseMetrics = courses.map((c) => {
      const enrollmentsCount = c.enrollments.length;
      const completed = c.enrollments.filter((e) => Boolean(e.completedAt)).length;
      const completionRate =
        enrollmentsCount > 0 ? Math.round((completed / enrollmentsCount) * 100) : 0;
      const courseAvgRating =
        c.reviews.length > 0
          ? Number(
              (c.reviews.reduce((s, r) => s + r.rating, 0) / c.reviews.length).toFixed(1),
            )
          : 0;
      const attempts = c.quizzes.flatMap((q) => q.attempts);
      const quizPassRate =
        attempts.length > 0
          ? Math.round((attempts.filter((a) => a.passed).length / attempts.length) * 100)
          : 0;

      return {
        courseId: c.id,
        title: c.title,
        category: c.category,
        status: c.status,
        enrollments: enrollmentsCount,
        completionRate,
        avgRating: courseAvgRating,
        quizPassRate,
      };
    });

    return {
      kpis: {
        totalCourses,
        totalEnrollments,
        completedEnrollments,
        avgCompletionRate,
        avgRating,
      },
      courseMetrics,
    };
  }

  async getAdminAnalytics() {
    const [
      usersByRole,
      totalCourses,
      publishedCourses,
      totalEnrollments,
      completedEnrollments,
      totalCertificates,
      totalQuizAttempts,
      passedQuizAttempts,
      coursesWithStats,
      aiHealth,
    ] = await Promise.all([
      this.prisma.user.groupBy({ by: ['role'], _count: { id: true } }),
      this.prisma.course.count(),
      this.prisma.course.count({ where: { status: 'PUBLISHED' } }),
      this.prisma.enrollment.count(),
      this.prisma.enrollment.count({ where: { completedAt: { not: null } } }),
      this.prisma.certificate.count(),
      this.prisma.quizAttempt.count(),
      this.prisma.quizAttempt.count({ where: { passed: true } }),
      this.prisma.course.findMany({
        include: {
          _count: { select: { enrollments: true } },
          reviews: { select: { rating: true } },
        },
      }),
      this.recommendationsService.checkAiHealth(),
    ]);

    const categoryEnrollmentsMap = new Map<string, number>();
    for (const c of coursesWithStats) {
      categoryEnrollmentsMap.set(
        c.category,
        (categoryEnrollmentsMap.get(c.category) || 0) + c._count.enrollments,
      );
    }

    const enrollmentsByCategory = Array.from(categoryEnrollmentsMap.entries()).map(
      ([category, enrollments]) => ({ category, enrollments }),
    );

    const topCourses = coursesWithStats
      .map((c) => {
        const avgRating =
          c.reviews.length > 0
            ? Number(
                (c.reviews.reduce((s, r) => s + r.rating, 0) / c.reviews.length).toFixed(1),
              )
            : 0;
        return {
          id: c.id,
          title: c.title,
          category: c.category,
          enrollments: c._count.enrollments,
          avgRating,
        };
      })
      .sort((a, b) => b.enrollments - a.enrollments)
      .slice(0, 6);

    const totalUsers = usersByRole.reduce((s, u) => s + u._count.id, 0);

    return {
      kpis: {
        totalUsers,
        totalCourses,
        publishedCourses,
        totalEnrollments,
        completionRate:
          totalEnrollments > 0
            ? Math.round((completedEnrollments / totalEnrollments) * 100)
            : 0,
        totalCertificates,
        quizPassRate:
          totalQuizAttempts > 0
            ? Math.round((passedQuizAttempts / totalQuizAttempts) * 100)
            : 0,
      },
      usersByRole: usersByRole.map((u) => ({ role: u.role, count: u._count.id })),
      enrollmentsByCategory,
      topCourses,
      aiService: aiHealth,
    };
  }
}
