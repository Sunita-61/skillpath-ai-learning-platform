import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { CourseStatus } from '@prisma/client';
import axios from 'axios';
import { PrismaService } from '../prisma/prisma.service';

export interface MissingSkillPayload {
  name: string;
  importance: string;
  gap: number;
}

@Injectable()
export class RecommendationsService {
  private readonly logger = new Logger(RecommendationsService.name);
  private readonly aiServiceUrl: string;

  constructor(
    private prisma: PrismaService,
    private configService: ConfigService,
  ) {
    this.aiServiceUrl =
      this.configService.get<string>('AI_SERVICE_URL') || 'http://localhost:8000';
  }

  async checkAiHealth(): Promise<{ status: string; url: string; algorithms?: string[] }> {
    try {
      const res = await axios.get(`${this.aiServiceUrl}/health`, { timeout: 2500 });
      return {
        status: res.data?.status === 'ok' ? 'online' : 'degraded',
        url: this.aiServiceUrl,
        algorithms: res.data?.algorithms || [],
      };
    } catch {
      return { status: 'offline', url: this.aiServiceUrl };
    }
  }

  private async loadCatalogAndInteractions() {
    const [courses, enrollments, reviews, quizAttempts] = await Promise.all([
      this.prisma.course.findMany({
        where: { status: CourseStatus.PUBLISHED },
        include: {
          instructor: { select: { id: true, name: true } },
          courseSkills: { include: { skill: true } },
          reviews: { select: { rating: true } },
          modules: { select: { _count: { select: { lessons: true } } } },
          _count: { select: { enrollments: true, quizzes: true } },
        },
      }),
      this.prisma.enrollment.findMany(),
      this.prisma.review.findMany(),
      this.prisma.quizAttempt.findMany({
        where: { passed: true },
        include: { quiz: { select: { courseId: true } } },
      }),
    ]);

    const reviewMap = new Map<string, number>();
    for (const r of reviews) {
      reviewMap.set(`${r.userId}:${r.courseId}`, r.rating);
    }

    const passedQuizSet = new Set<string>();
    for (const qa of quizAttempts) {
      passedQuizSet.add(`${qa.userId}:${qa.quiz.courseId}`);
    }

    const courseDetailsMap = new Map<string, any>();
    const aiCourses = courses.map((c) => {
      const ratings = c.reviews.map((r) => r.rating);
      const avgRating =
        ratings.length > 0
          ? Number((ratings.reduce((a, b) => a + b, 0) / ratings.length).toFixed(1))
          : 0;
      const lessonCount = c.modules.reduce((s, m) => s + m._count.lessons, 0);

      const formatted = {
        id: c.id,
        title: c.title,
        slug: c.slug,
        shortDescription: c.shortDescription,
        description: c.description,
        category: c.category,
        level: c.level,
        durationHours: c.durationHours,
        tags: c.tags,
        instructor: c.instructor,
        skills: c.courseSkills.map((cs) => ({
          id: cs.skill.id,
          name: cs.skill.name,
          category: cs.skill.category,
        })),
        avgRating,
        reviewCount: ratings.length,
        enrollmentCount: c._count.enrollments,
        lessonCount,
        quizCount: c._count.quizzes,
      };
      courseDetailsMap.set(c.id, formatted);

      return {
        id: c.id,
        title: c.title,
        shortDescription: c.shortDescription,
        description: c.description,
        category: c.category,
        level: c.level,
        tags: c.tags,
        skills: c.courseSkills.map((cs) => cs.skill.name),
        avgRating,
        enrollmentCount: c._count.enrollments,
      };
    });

    const interactions = enrollments.map((e) => ({
      userId: e.userId,
      courseId: e.courseId,
      progressPercent: e.progressPercent,
      rating: reviewMap.get(`${e.userId}:${e.courseId}`) ?? null,
      quizPassed: passedQuizSet.has(`${e.userId}:${e.courseId}`),
      completed: Boolean(e.completedAt),
    }));

    return { aiCourses, interactions, courseDetailsMap };
  }

  private async getUserProfileContext(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        userSkills: { include: { skill: true } },
        targetCareer: {
          include: {
            requiredSkills: { include: { skill: true } },
          },
        },
      },
    });

    const userSkills = (user?.userSkills || []).map((us) => us.skill.name);
    const proficiencyMap = new Map(
      (user?.userSkills || []).map((us) => [us.skillId, us.proficiency]),
    );

    const missingCareerSkills: MissingSkillPayload[] = [];
    if (user?.targetCareer) {
      for (const req of user.targetCareer.requiredSkills) {
        const current = proficiencyMap.get(req.skillId) ?? 0;
        if (current < req.requiredLevel) {
          missingCareerSkills.push({
            name: req.skill.name,
            importance: req.importance,
            gap: req.requiredLevel - current,
          });
        }
      }
    }

    return { userSkills, missingCareerSkills };
  }

  private hydrateRecommendations(
    rawRecs: any[],
    courseDetailsMap: Map<string, any>,
  ) {
    return rawRecs
      .filter((r) => courseDetailsMap.has(r.courseId))
      .map((r) => ({
        ...r,
        course: courseDetailsMap.get(r.courseId),
      }));
  }

  async getPersonalized(
    userId: string,
    mode: 'personalized' | 'content-based' | 'collaborative' = 'personalized',
    topN = 6,
  ) {
    const [{ aiCourses, interactions, courseDetailsMap }, { userSkills, missingCareerSkills }] =
      await Promise.all([
        this.loadCatalogAndInteractions(),
        this.getUserProfileContext(userId),
      ]);

    const endpoint =
      mode === 'content-based'
        ? '/recommend/content-based'
        : mode === 'collaborative'
          ? '/recommend/collaborative'
          : '/recommend/personalized';

    try {
      const response = await axios.post(
        `${this.aiServiceUrl}${endpoint}`,
        {
          userId,
          userSkills,
          missingCareerSkills,
          courses: aiCourses,
          interactions,
          topN,
        },
        { timeout: 5000 },
      );

      return {
        source: 'ai-service',
        algorithm: response.data.algorithm,
        recommendations: this.hydrateRecommendations(
          response.data.recommendations || [],
          courseDetailsMap,
        ),
      };
    } catch (err: any) {
      this.logger.warn(`AI service unavailable for ${endpoint}, using fallback: ${err.message}`);
      const enrolled = new Set(
        interactions.filter((i) => i.userId === userId).map((i) => i.courseId),
      );
      const missingLower = new Set(missingCareerSkills.map((m) => m.name.toLowerCase()));

      const fallback = Array.from(courseDetailsMap.values())
        .filter((c) => !enrolled.has(c.id))
        .map((c) => {
          const covered = c.skills
            .filter((s: any) => missingLower.has(s.name.toLowerCase()))
            .map((s: any) => s.name);
          const score = Math.min(
            98,
            Math.round(c.avgRating * 14 + covered.length * 12 + Math.min(20, c.enrollmentCount)),
          );
          return {
            courseId: c.id,
            score,
            breakdown: {
              contentScore: 0,
              collaborativeScore: 0,
              skillGapScore: covered.length > 0 ? 80 : 20,
              popularityScore: Math.round((c.avgRating / 5) * 100),
            },
            reasons:
              covered.length > 0
                ? [`Closes career skill gaps: ${covered.join(', ')}`]
                : ['Highly rated course in the catalog'],
            coveredMissingSkills: covered,
            gapClosurePercent: 0,
            course: c,
          };
        })
        .sort((a, b) => b.score - a.score)
        .slice(0, topN);

      return {
        source: 'fallback',
        algorithm: 'deterministic-skill-popularity-fallback',
        recommendations: fallback,
      };
    }
  }

  async getSimilarCourses(courseId: string, topN = 4) {
    const { aiCourses, courseDetailsMap } = await this.loadCatalogAndInteractions();
    const target = courseDetailsMap.get(courseId);
    if (!target) {
      return { source: 'fallback', algorithm: 'none', recommendations: [] };
    }

    try {
      const response = await axios.post(
        `${this.aiServiceUrl}/recommend/similar`,
        {
          courseId,
          courses: aiCourses,
          topN,
        },
        { timeout: 5000 },
      );

      return {
        source: 'ai-service',
        algorithm: response.data.algorithm,
        recommendations: this.hydrateRecommendations(
          response.data.recommendations || [],
          courseDetailsMap,
        ),
      };
    } catch (err: any) {
      this.logger.warn(`AI service unavailable for /recommend/similar: ${err.message}`);
      const targetSkillNames = new Set(target.skills.map((s: any) => s.name));
      const fallback = Array.from(courseDetailsMap.values())
        .filter((c) => c.id !== courseId)
        .map((c) => {
          const shared = c.skills
            .filter((s: any) => targetSkillNames.has(s.name))
            .map((s: any) => s.name);
          const sameCat = c.category === target.category ? 25 : 0;
          const score = Math.min(95, shared.length * 25 + sameCat + 20);
          return {
            courseId: c.id,
            score,
            breakdown: {
              contentScore: score,
              collaborativeScore: 0,
              skillGapScore: 0,
              popularityScore: Math.round((c.avgRating / 5) * 100),
            },
            reasons:
              shared.length > 0
                ? [`Shares skills: ${shared.join(', ')}`]
                : [`Related in ${c.category}`],
            coveredMissingSkills: [],
            gapClosurePercent: 0,
            course: c,
          };
        })
        .sort((a, b) => b.score - a.score)
        .slice(0, topN);

      return {
        source: 'fallback',
        algorithm: 'skill-category-overlap-fallback',
        recommendations: fallback,
      };
    }
  }

  async getSkillGapRecommendations(
    careerTitle: string,
    currentSkills: string[],
    missingSkills: MissingSkillPayload[],
    enrolledCourseIds: string[],
    topN = 6,
  ) {
    const { aiCourses, courseDetailsMap } = await this.loadCatalogAndInteractions();

    try {
      const response = await axios.post(
        `${this.aiServiceUrl}/recommend/skill-gap`,
        {
          careerTitle,
          currentSkills,
          missingSkills,
          enrolledCourseIds,
          courses: aiCourses,
          topN,
        },
        { timeout: 5000 },
      );

      return {
        source: 'ai-service',
        algorithm: response.data.algorithm,
        recommendations: this.hydrateRecommendations(
          response.data.recommendations || [],
          courseDetailsMap,
        ),
      };
    } catch (err: any) {
      this.logger.warn(`AI service unavailable for /recommend/skill-gap: ${err.message}`);
      const enrolledSet = new Set(enrolledCourseIds);
      const missingLower = new Set(missingSkills.map((m) => m.name.toLowerCase()));

      const fallback = Array.from(courseDetailsMap.values())
        .filter((c) => !enrolledSet.has(c.id))
        .map((c) => {
          const covered = c.skills
            .filter((s: any) => missingLower.has(s.name.toLowerCase()))
            .map((s: any) => s.name);
          const closure =
            missingSkills.length > 0
              ? Number(((covered.length / missingSkills.length) * 100).toFixed(1))
              : 0;
          return {
            courseId: c.id,
            score: Math.min(99, Math.round(closure * 0.8 + c.avgRating * 4)),
            breakdown: {
              contentScore: 0,
              collaborativeScore: 0,
              skillGapScore: Math.round(closure),
              popularityScore: Math.round((c.avgRating / 5) * 100),
            },
            reasons:
              covered.length > 0
                ? [`Directly teaches missing skills: ${covered.join(', ')}`]
                : [`Relevant for ${careerTitle}`],
            coveredMissingSkills: covered,
            gapClosurePercent: closure,
            course: c,
          };
        })
        .sort((a, b) => b.coveredMissingSkills.length - a.coveredMissingSkills.length || b.score - a.score)
        .slice(0, topN);

      return {
        source: 'fallback',
        algorithm: 'skill-gap-coverage-fallback',
        recommendations: fallback,
      };
    }
  }

  async getTrending(limit = 6) {
    const { courseDetailsMap } = await this.loadCatalogAndInteractions();
    return Array.from(courseDetailsMap.values())
      .sort((a, b) => b.enrollmentCount - a.enrollmentCount || b.avgRating - a.avgRating)
      .slice(0, limit);
  }
}
