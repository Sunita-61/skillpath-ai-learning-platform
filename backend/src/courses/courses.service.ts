import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { CourseStatus, Role } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import {
  CreateCourseDto,
  CreateLessonDto,
  CreateModuleDto,
  CreateReviewDto,
  QueryCoursesDto,
  UpdateCourseDto,
  UpdateLessonDto,
} from './dto/courses.dto';
import { AuthUser } from '../common/decorators/current-user.decorator';

@Injectable()
export class CoursesService {
  constructor(private prisma: PrismaService) {}

  private slugify(title: string): string {
    const base = title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
    return `${base}-${Date.now().toString(36).slice(-4)}`;
  }

  private formatCourseSummary(course: any) {
    const ratings = (course.reviews || []).map((r: any) => r.rating);
    const avgRating =
      ratings.length > 0
        ? Number((ratings.reduce((a: number, b: number) => a + b, 0) / ratings.length).toFixed(1))
        : 0;
    const lessonCount = (course.modules || []).reduce(
      (sum: number, m: any) => sum + (m.lessons?.length ?? m._count?.lessons ?? 0),
      0,
    );

    return {
      id: course.id,
      title: course.title,
      slug: course.slug,
      shortDescription: course.shortDescription,
      description: course.description,
      category: course.category,
      level: course.level,
      status: course.status,
      thumbnailUrl: course.thumbnailUrl,
      durationHours: course.durationHours,
      tags: course.tags,
      createdAt: course.createdAt,
      instructor: course.instructor,
      skills: (course.courseSkills || []).map((cs: any) => ({
        id: cs.skill.id,
        name: cs.skill.name,
        category: cs.skill.category,
        weight: cs.weight,
      })),
      avgRating,
      reviewCount: ratings.length,
      enrollmentCount: course._count?.enrollments ?? 0,
      lessonCount,
      quizCount: course._count?.quizzes ?? (course.quizzes?.length ?? 0),
    };
  }

  async findAll(query: QueryCoursesDto, user?: AuthUser) {
    const page = query.page || 1;
    const limit = query.limit || 12;

    const where: any = {};
    if (!(query.includeAll === 'true' && user?.role === Role.ADMIN)) {
      where.status = CourseStatus.PUBLISHED;
    }

    if (query.category && query.category !== 'ALL') {
      where.category = query.category;
    }

    if (query.level) {
      where.level = query.level;
    }

    if (query.skill) {
      where.courseSkills = {
        some: {
          skill: {
            name: { equals: query.skill, mode: 'insensitive' },
          },
        },
      };
    }

    if (query.search && query.search.trim().length > 0) {
      const q = query.search.trim();
      where.OR = [
        { title: { contains: q, mode: 'insensitive' } },
        { shortDescription: { contains: q, mode: 'insensitive' } },
        { description: { contains: q, mode: 'insensitive' } },
        { category: { contains: q, mode: 'insensitive' } },
        { tags: { has: q.toLowerCase() } },
        {
          courseSkills: {
            some: { skill: { name: { contains: q, mode: 'insensitive' } } },
          },
        },
      ];
    }

    const courses = await this.prisma.course.findMany({
      where,
      include: {
        instructor: { select: { id: true, name: true, bio: true } },
        courseSkills: { include: { skill: true } },
        reviews: { select: { rating: true } },
        modules: { select: { _count: { select: { lessons: true } } } },
        _count: { select: { enrollments: true, quizzes: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    let formatted = courses.map((c) => this.formatCourseSummary(c));

    switch (query.sort) {
      case 'popular':
        formatted.sort((a, b) => b.enrollmentCount - a.enrollmentCount);
        break;
      case 'rating':
        formatted.sort((a, b) => b.avgRating - a.avgRating || b.reviewCount - a.reviewCount);
        break;
      case 'duration':
        formatted.sort((a, b) => a.durationHours - b.durationHours);
        break;
      case 'newest':
      default:
        break;
    }

    const total = formatted.length;
    const start = (page - 1) * limit;
    const data = formatted.slice(start, start + limit);

    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    };
  }

  async getCategories() {
    const grouped = await this.prisma.course.groupBy({
      by: ['category'],
      where: { status: CourseStatus.PUBLISHED },
      _count: { id: true },
      orderBy: { _count: { id: 'desc' } },
    });
    return grouped.map((g) => ({ category: g.category, count: g._count.id }));
  }

  async getInstructorCourses(user: AuthUser) {
    const where = user.role === Role.ADMIN ? {} : { instructorId: user.id };
    const courses = await this.prisma.course.findMany({
      where,
      include: {
        instructor: { select: { id: true, name: true, email: true } },
        courseSkills: { include: { skill: true } },
        reviews: { select: { rating: true } },
        modules: {
          orderBy: { order: 'asc' },
          include: { lessons: { orderBy: { order: 'asc' } } },
        },
        quizzes: {
          include: { _count: { select: { questions: true, attempts: true } } },
        },
        _count: { select: { enrollments: true, quizzes: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return courses.map((c) => ({
      ...this.formatCourseSummary(c),
      modules: c.modules,
      quizzes: c.quizzes,
    }));
  }

  async findOne(id: string, user?: AuthUser) {
    const course = await this.prisma.course.findUnique({
      where: { id },
      include: {
        instructor: { select: { id: true, name: true, bio: true } },
        courseSkills: { include: { skill: true } },
        modules: {
          orderBy: { order: 'asc' },
          include: {
            lessons: { orderBy: { order: 'asc' } },
          },
        },
        quizzes: {
          include: {
            questions: { orderBy: { order: 'asc' } },
          },
        },
        reviews: {
          orderBy: { createdAt: 'desc' },
          include: { user: { select: { id: true, name: true } } },
        },
        _count: { select: { enrollments: true, quizzes: true } },
      },
    });

    if (!course) {
      throw new NotFoundException('Course not found');
    }

    const isOwnerOrAdmin =
      user && (user.role === Role.ADMIN || course.instructorId === user.id);

    const sanitizedQuizzes = course.quizzes.map((q) => ({
      id: q.id,
      courseId: q.courseId,
      title: q.title,
      description: q.description,
      passingScore: q.passingScore,
      questionCount: q.questions.length,
      questions: q.questions.map((question) => {
        if (isOwnerOrAdmin) return question;
        const { correctIndex: _hidden, explanation: _exp, ...safeQ } = question;
        return safeQ;
      }),
    }));

    let enrollment: any = null;
    if (user) {
      enrollment = await this.prisma.enrollment.findUnique({
        where: { userId_courseId: { userId: user.id, courseId: course.id } },
      });
    }

    if (course.status !== CourseStatus.PUBLISHED && !isOwnerOrAdmin && !enrollment) {
      throw new NotFoundException('Course not found');
    }

    return {
      ...this.formatCourseSummary(course),
      modules: course.modules,
      quizzes: sanitizedQuizzes,
      reviews: course.reviews,
      enrollment,
    };
  }

  async create(dto: CreateCourseDto, instructorId: string) {
    const slug = this.slugify(dto.title);

    const course = await this.prisma.course.create({
      data: {
        title: dto.title.trim(),
        slug,
        shortDescription: dto.shortDescription.trim(),
        description: dto.description.trim(),
        category: dto.category.trim(),
        level: dto.level || 'BEGINNER',
        status: dto.status || CourseStatus.PUBLISHED,
        thumbnailUrl: dto.thumbnailUrl,
        durationHours: dto.durationHours ?? 4,
        tags: dto.tags || [],
        instructorId,
        courseSkills:
          dto.skillIds && dto.skillIds.length > 0
            ? {
                create: Array.from(new Set(dto.skillIds)).map((skillId) => ({
                  skillId,
                  weight: 3,
                })),
              }
            : undefined,
        modules:
          dto.modules && dto.modules.length > 0
            ? {
                create: dto.modules.map((m, mIdx) => ({
                  title: m.title,
                  order: m.order ?? mIdx + 1,
                  lessons:
                    m.lessons && m.lessons.length > 0
                      ? {
                          create: m.lessons.map((l, lIdx) => ({
                            title: l.title,
                            content: l.content,
                            videoUrl: l.videoUrl,
                            type: l.type || 'VIDEO',
                            durationMin: l.durationMin ?? 10,
                            order: l.order ?? lIdx + 1,
                          })),
                        }
                      : undefined,
                })),
              }
            : undefined,
      },
      include: {
        instructor: { select: { id: true, name: true, email: true } },
        courseSkills: { include: { skill: true } },
        modules: { include: { lessons: true } },
      },
    });

    return course;
  }

  private async ensureCanManage(courseId: string, user: AuthUser) {
    const course = await this.prisma.course.findUnique({ where: { id: courseId } });
    if (!course) throw new NotFoundException('Course not found');
    if (user.role !== Role.ADMIN && course.instructorId !== user.id) {
      throw new ForbiddenException('You can only modify your own courses');
    }
    return course;
  }

  async update(courseId: string, dto: UpdateCourseDto, user: AuthUser) {
    await this.ensureCanManage(courseId, user);

    if (dto.skillIds) {
      await this.prisma.courseSkill.deleteMany({ where: { courseId } });
      if (dto.skillIds.length > 0) {
        await this.prisma.courseSkill.createMany({
          data: dto.skillIds.map((skillId) => ({ courseId, skillId, weight: 3 })),
          skipDuplicates: true,
        });
      }
    }

    return this.prisma.course.update({
      where: { id: courseId },
      data: {
        title: dto.title?.trim(),
        shortDescription: dto.shortDescription?.trim(),
        description: dto.description?.trim(),
        category: dto.category?.trim(),
        level: dto.level,
        status: dto.status,
        thumbnailUrl: dto.thumbnailUrl,
        durationHours: dto.durationHours,
        tags: dto.tags,
      },
      include: {
        courseSkills: { include: { skill: true } },
      },
    });
  }

  async remove(courseId: string, user: AuthUser) {
    await this.ensureCanManage(courseId, user);
    await this.prisma.course.delete({ where: { id: courseId } });
    return { deleted: true, id: courseId };
  }

  async addModule(courseId: string, dto: CreateModuleDto, user: AuthUser) {
    await this.ensureCanManage(courseId, user);
    const count = await this.prisma.module.count({ where: { courseId } });
    return this.prisma.module.create({
      data: {
        courseId,
        title: dto.title.trim(),
        order: dto.order ?? count + 1,
        lessons:
          dto.lessons && dto.lessons.length > 0
            ? {
                create: dto.lessons.map((l, idx) => ({
                  title: l.title,
                  content: l.content,
                  videoUrl: l.videoUrl,
                  type: l.type || 'VIDEO',
                  durationMin: l.durationMin ?? 10,
                  order: l.order ?? idx + 1,
                })),
              }
            : undefined,
      },
      include: { lessons: true },
    });
  }

  async deleteModule(courseId: string, moduleId: string, user: AuthUser) {
    await this.ensureCanManage(courseId, user);
    const mod = await this.prisma.module.findUnique({ where: { id: moduleId } });
    if (!mod || mod.courseId !== courseId) {
      throw new NotFoundException('Module not found in this course');
    }
    await this.prisma.module.delete({ where: { id: moduleId } });
    return { deleted: true, id: moduleId };
  }

  async addLesson(courseId: string, moduleId: string, dto: CreateLessonDto, user: AuthUser) {
    await this.ensureCanManage(courseId, user);
    const mod = await this.prisma.module.findUnique({ where: { id: moduleId } });
    if (!mod || mod.courseId !== courseId) {
      throw new NotFoundException('Module not found in this course');
    }
    const count = await this.prisma.lesson.count({ where: { moduleId } });
    return this.prisma.lesson.create({
      data: {
        moduleId,
        title: dto.title.trim(),
        content: dto.content,
        videoUrl: dto.videoUrl,
        type: dto.type || 'VIDEO',
        durationMin: dto.durationMin ?? 10,
        order: dto.order ?? count + 1,
      },
    });
  }

  async updateLesson(courseId: string, lessonId: string, dto: UpdateLessonDto, user: AuthUser) {
    await this.ensureCanManage(courseId, user);
    const lesson = await this.prisma.lesson.findUnique({
      where: { id: lessonId },
      include: { module: true },
    });
    if (!lesson || lesson.module.courseId !== courseId) {
      throw new NotFoundException('Lesson not found in this course');
    }
    return this.prisma.lesson.update({
      where: { id: lessonId },
      data: dto,
    });
  }

  async deleteLesson(courseId: string, lessonId: string, user: AuthUser) {
    await this.ensureCanManage(courseId, user);
    const lesson = await this.prisma.lesson.findUnique({
      where: { id: lessonId },
      include: { module: true },
    });
    if (!lesson || lesson.module.courseId !== courseId) {
      throw new NotFoundException('Lesson not found in this course');
    }
    await this.prisma.lesson.delete({ where: { id: lessonId } });
    return { deleted: true, id: lessonId };
  }

  async upsertReview(courseId: string, userId: string, dto: CreateReviewDto) {
    const enrollment = await this.prisma.enrollment.findUnique({
      where: { userId_courseId: { userId, courseId } },
    });
    if (!enrollment) {
      throw new ForbiddenException('You must be enrolled in this course to leave a review');
    }

    return this.prisma.review.upsert({
      where: { userId_courseId: { userId, courseId } },
      update: { rating: dto.rating, comment: dto.comment?.trim() },
      create: {
        userId,
        courseId,
        rating: dto.rating,
        comment: dto.comment?.trim(),
      },
      include: { user: { select: { id: true, name: true } } },
    });
  }
}
