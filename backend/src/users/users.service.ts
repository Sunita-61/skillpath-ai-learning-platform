import { Injectable, ConflictException, NotFoundException, BadRequestException } from '@nestjs/common';
import { Role } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import {
  CreateSkillDto,
  UpdateProfileDto,
  UpdateUserRoleDto,
  UpdateUserSkillsDto,
} from './dto/users.dto';

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  async listSkills() {
    return this.prisma.skill.findMany({
      orderBy: [{ category: 'asc' }, { name: 'asc' }],
    });
  }

  async createSkill(dto: CreateSkillDto) {
    const existing = await this.prisma.skill.findUnique({ where: { name: dto.name.trim() } });
    if (existing) {
      throw new ConflictException('Skill already exists');
    }
    return this.prisma.skill.create({
      data: { name: dto.name.trim(), category: dto.category.trim() },
    });
  }

  async updateProfile(userId: string, dto: UpdateProfileDto) {
    const user = await this.prisma.user.update({
      where: { id: userId },
      data: {
        name: dto.name?.trim(),
        bio: dto.bio,
        avatarUrl: dto.avatarUrl,
      },
      include: {
        userSkills: { include: { skill: true } },
        targetCareer: true,
      },
    });
    const { passwordHash: _, ...rest } = user;
    return rest;
  }

  async updateUserSkills(userId: string, dto: UpdateUserSkillsDto) {
    // Deduplicate incoming skills and preserve course-earned skills from accidental downgrade
    const dedupedMap = new Map<string, number>();
    for (const s of dto.skills) {
      dedupedMap.set(s.skillId, s.proficiency);
    }

    const existing = await this.prisma.userSkill.findMany({ where: { userId } });
    const existingMap = new Map(existing.map((e) => [e.skillId, e]));

    // Remove self-reported skills omitted from the submitted list (keep COURSE_COMPLETED skills)
    for (const ex of existing) {
      if (!dedupedMap.has(ex.skillId) && ex.source !== 'COURSE_COMPLETED') {
        await this.prisma.userSkill.delete({ where: { id: ex.id } });
      }
    }

    for (const [skillId, proficiency] of dedupedMap.entries()) {
      const prev = existingMap.get(skillId);
      const nextProficiency =
        prev?.source === 'COURSE_COMPLETED'
          ? Math.max(prev.proficiency, proficiency)
          : proficiency;

      await this.prisma.userSkill.upsert({
        where: { userId_skillId: { userId, skillId } },
        update: { proficiency: nextProficiency },
        create: {
          userId,
          skillId,
          proficiency: nextProficiency,
          source: 'SELF',
        },
      });
    }

    return this.prisma.userSkill.findMany({
      where: { userId },
      include: { skill: true },
      orderBy: { proficiency: 'desc' },
    });
  }

  async listUsers() {
    const users = await this.prisma.user.findMany({
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
        targetCareer: { select: { id: true, title: true } },
        _count: {
          select: {
            enrollments: true,
            certificates: true,
            coursesCreated: true,
          },
        },
      },
    });
    return users;
  }

  async updateUserRole(userId: string, dto: UpdateUserRoleDto, actorId?: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundException('User not found');
    if (actorId && userId === actorId && dto.role !== Role.ADMIN) {
      throw new BadRequestException('You cannot demote your own admin account');
    }

    return this.prisma.user.update({
      where: { id: userId },
      data: { role: dto.role },
      select: { id: true, name: true, email: true, role: true },
    });
  }
}
