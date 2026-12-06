import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CertificatesService } from '../certificates/certificates.service';

@Injectable()
export class EnrollmentsService {
  constructor(
    private prisma: PrismaService,
    private certificatesService: CertificatesService,
  ) {}

  async enroll(userId: string, courseId: string) {
    const course = await this.prisma.course.findUnique({ where: { id: courseId } });
    if (!course) throw new NotFoundException('Course not found');
    if (course.status !== 'PUBLISHED') {
      throw new BadRequestException('Cannot enroll in an unpublished course');
    }

    const enrollment = await this.prisma.enrollment.upsert({
      where: { userId_courseId: { userId, courseId } },
      update: { lastAccessedAt: new Date() },
      create: { userId, courseId, progressPercent: 0 },
      include: {
        course: { select: { id: true, title: true, slug: true } },
      },
    });

    return enrollment;
  }

  async getMyEnrollments(userId: string) {
    const enrollments = await this.prisma.enrollment.findMany({
      where: { userId },
      orderBy: { lastAccessedAt: 'desc' },
      include: {
        course: {
          include: {
            instructor: { select: { id: true, name: true } },
            courseSkills: { include: { skill: true } },
            modules: { include: { lessons: { select: { id: true } } } },
            quizzes: { select: { id: true, title: true, passingScore: true } },
            reviews: { select: { rating: true } },
          },
        },
      },
    });

    const certs = await this.prisma.certificate.findMany({ where: { userId } });
    const certByCourse = new Map(certs.map((c) => [c.courseId, c]));

    return enrollments.map((e) => {
      const totalLessons = e.course.modules.reduce((sum, m) => sum + m.lessons.length, 0);
      const ratings = e.course.reviews.map((r) => r.rating);
      const avgRating =
        ratings.length > 0
          ? Number((ratings.reduce((a, b) => a + b, 0) / ratings.length).toFixed(1))
          : 0;

      return {
        id: e.id,
        courseId: e.courseId,
        progressPercent: e.progressPercent,
        completedAt: e.completedAt,
        enrolledAt: e.enrolledAt,
        lastAccessedAt: e.lastAccessedAt,
        certificate: certByCourse.get(e.courseId) || null,
        course: {
          id: e.course.id,
          title: e.course.title,
          slug: e.course.slug,
          shortDescription: e.course.shortDescription,
          category: e.course.category,
          level: e.course.level,
          durationHours: e.course.durationHours,
          instructor: e.course.instructor,
          skills: e.course.courseSkills.map((cs) => cs.skill),
          lessonCount: totalLessons,
          quizCount: e.course.quizzes.length,
          avgRating,
        },
      };
    });
  }

  async getCourseProgress(userId: string, courseId: string) {
    const enrollment = await this.prisma.enrollment.findUnique({
      where: { userId_courseId: { userId, courseId } },
    });
    if (!enrollment) {
      throw new NotFoundException('You are not enrolled in this course');
    }

    const course = await this.prisma.course.findUnique({
      where: { id: courseId },
      include: {
        modules: {
          orderBy: { order: 'asc' },
          include: { lessons: { orderBy: { order: 'asc' } } },
        },
        quizzes: {
          include: {
            attempts: {
              where: { userId },
              orderBy: { attemptedAt: 'desc' },
            },
          },
        },
      },
    });
    if (!course) throw new NotFoundException('Course not found');

    const allLessonIds = course.modules.flatMap((m) => m.lessons.map((l) => l.id));
    const progressRows = await this.prisma.lessonProgress.findMany({
      where: { userId, lessonId: { in: allLessonIds }, completed: true },
    });
    const completedLessonIds = progressRows.map((p) => p.lessonId);

    const certificate = await this.prisma.certificate.findUnique({
      where: { userId_courseId: { userId, courseId } },
    });

    const quizStatus = course.quizzes.map((q) => ({
      quizId: q.id,
      title: q.title,
      passingScore: q.passingScore,
      passed: q.attempts.some((a) => a.passed),
      bestScore: q.attempts.length > 0 ? Math.max(...q.attempts.map((a) => a.score)) : null,
      attemptCount: q.attempts.length,
    }));

    return {
      enrollment,
      completedLessonIds,
      totalLessons: allLessonIds.length,
      completedLessons: completedLessonIds.length,
      progressPercent: enrollment.progressPercent,
      quizStatus,
      allQuizzesPassed: quizStatus.every((q) => q.passed),
      certificate,
    };
  }

  async toggleLessonCompletion(userId: string, courseId: string, lessonId: string) {
    const enrollment = await this.prisma.enrollment.findUnique({
      where: { userId_courseId: { userId, courseId } },
    });
    if (!enrollment) {
      throw new BadRequestException('Please enroll in this course before tracking progress');
    }

    const lesson = await this.prisma.lesson.findUnique({
      where: { id: lessonId },
      include: { module: true },
    });
    if (!lesson || lesson.module.courseId !== courseId) {
      throw new NotFoundException('Lesson not found in this course');
    }

    const existing = await this.prisma.lessonProgress.findUnique({
      where: { userId_lessonId: { userId, lessonId } },
    });

    const nextCompleted = !(existing?.completed ?? false);

    await this.prisma.lessonProgress.upsert({
      where: { userId_lessonId: { userId, lessonId } },
      update: {
        completed: nextCompleted,
        completedAt: nextCompleted ? new Date() : null,
      },
      create: {
        userId,
        lessonId,
        completed: nextCompleted,
        completedAt: nextCompleted ? new Date() : null,
      },
    });

    const completionResult = await this.certificatesService.checkAndAwardCourseCompletion(
      userId,
      courseId,
    );

    return {
      lessonId,
      completed: nextCompleted,
      courseCompleted: completionResult.completed,
      progressPercent: completionResult.progressPercent,
      allQuizzesPassed: completionResult.allQuizzesPassed,
      certificate: completionResult.certificate,
    };
  }
}
