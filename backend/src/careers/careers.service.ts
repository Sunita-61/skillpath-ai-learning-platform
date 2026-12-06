import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { RecommendationsService } from '../recommendations/recommendations.service';
import { CreateCareerPathDto } from './dto/careers.dto';

@Injectable()
export class CareersService {
  constructor(
    private prisma: PrismaService,
    private recommendationsService: RecommendationsService,
  ) {}

  async listCareers() {
    const careers = await this.prisma.careerPath.findMany({
      include: {
        requiredSkills: {
          include: { skill: true },
          orderBy: { requiredLevel: 'desc' },
        },
        _count: { select: { targetUsers: true } },
      },
      orderBy: { title: 'asc' },
    });

    return careers.map((c) => ({
      id: c.id,
      title: c.title,
      slug: c.slug,
      description: c.description,
      averageSalary: c.averageSalary,
      demandLevel: c.demandLevel,
      targetUserCount: c._count.targetUsers,
      requiredSkills: c.requiredSkills.map((rs) => ({
        skillId: rs.skillId,
        name: rs.skill.name,
        category: rs.skill.category,
        requiredLevel: rs.requiredLevel,
        importance: rs.importance,
      })),
    }));
  }

  async createCareer(dto: CreateCareerPathDto) {
    const slug = dto.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');

    const existing = await this.prisma.careerPath.findFirst({
      where: { OR: [{ title: dto.title.trim() }, { slug }] },
    });
    if (existing) {
      throw new ConflictException('A career path with this title already exists');
    }

    return this.prisma.careerPath.create({
      data: {
        title: dto.title.trim(),
        slug,
        description: dto.description.trim(),
        averageSalary: dto.averageSalary,
        demandLevel: dto.demandLevel || 'High',
        requiredSkills: {
          create: dto.requiredSkills.map((rs) => ({
            skillId: rs.skillId,
            requiredLevel: rs.requiredLevel,
            importance: rs.importance || 'CORE',
          })),
        },
      },
      include: { requiredSkills: { include: { skill: true } } },
    });
  }

  async selectCareerGoal(userId: string, careerPathId: string) {
    const career = await this.prisma.careerPath.findUnique({ where: { id: careerPathId } });
    if (!career) throw new NotFoundException('Career path not found');

    await this.prisma.user.update({
      where: { id: userId },
      data: { targetCareerId: careerPathId },
    });

    return this.getSkillGapAnalysis(userId, careerPathId);
  }

  async getSkillGapAnalysis(userId: string, explicitCareerId?: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        userSkills: { include: { skill: true } },
        enrollments: { select: { courseId: true } },
      },
    });
    if (!user) throw new NotFoundException('User not found');

    const targetCareerId = explicitCareerId || user.targetCareerId;
    let career = targetCareerId
      ? await this.prisma.careerPath.findUnique({
          where: { id: targetCareerId },
          include: { requiredSkills: { include: { skill: true } } },
        })
      : null;

    if (!career) {
      career = await this.prisma.careerPath.findFirst({
        include: { requiredSkills: { include: { skill: true } } },
        orderBy: { title: 'asc' },
      });
    }

    if (!career) {
      throw new NotFoundException('No career paths configured');
    }

    const userSkillMap = new Map(
      user.userSkills.map((us) => [us.skillId, { proficiency: us.proficiency, source: us.source }]),
    );

    let earnedWeight = 0;
    let totalWeight = 0;

    const skillsBreakdown = career.requiredSkills.map((req) => {
      const current = userSkillMap.get(req.skillId)?.proficiency ?? 0;
      const source = userSkillMap.get(req.skillId)?.source ?? null;
      const gap = Math.max(0, req.requiredLevel - current);
      const status: 'ACQUIRED' | 'PARTIAL' | 'MISSING' =
        current >= req.requiredLevel ? 'ACQUIRED' : current > 0 ? 'PARTIAL' : 'MISSING';

      const importanceWeight = req.importance === 'CORE' ? 2 : 1;
      totalWeight += req.requiredLevel * importanceWeight;
      earnedWeight += Math.min(current, req.requiredLevel) * importanceWeight;

      return {
        skillId: req.skillId,
        name: req.skill.name,
        category: req.skill.category,
        importance: req.importance,
        requiredLevel: req.requiredLevel,
        currentLevel: current,
        gap,
        status,
        source,
      };
    });

    const readinessPercent =
      totalWeight > 0 ? Math.round((earnedWeight / totalWeight) * 100) : 100;

    const acquiredSkills = skillsBreakdown.filter((s) => s.status === 'ACQUIRED');
    const partialSkills = skillsBreakdown.filter((s) => s.status === 'PARTIAL');
    const missingSkills = skillsBreakdown.filter((s) => s.status === 'MISSING');

    const skillsToClose = skillsBreakdown
      .filter((s) => s.gap > 0)
      .map((s) => ({
        name: s.name,
        importance: s.importance,
        gap: s.gap,
      }));

    const aiRecs = await this.recommendationsService.getSkillGapRecommendations(
      career.title,
      user.userSkills.map((us) => us.skill.name),
      skillsToClose,
      user.enrollments.map((e) => e.courseId),
      6,
    );

    return {
      career: {
        id: career.id,
        title: career.title,
        slug: career.slug,
        description: career.description,
        averageSalary: career.averageSalary,
        demandLevel: career.demandLevel,
      },
      isSelectedGoal: user.targetCareerId === career.id,
      readinessPercent,
      summary: {
        totalRequired: skillsBreakdown.length,
        acquiredCount: acquiredSkills.length,
        partialCount: partialSkills.length,
        missingCount: missingSkills.length,
      },
      skillsBreakdown,
      recommendedCourses: aiRecs.recommendations,
      recommendationSource: aiRecs.source,
      recommendationAlgorithm: aiRecs.algorithm,
    };
  }
}
