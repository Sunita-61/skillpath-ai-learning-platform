import {
  Injectable,
  ConflictException,
  UnauthorizedException,
  NotFoundException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Role } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service';
import { LoginDto, RegisterDto } from './dto/auth.dto';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
  ) {}

  async register(dto: RegisterDto) {
    const email = dto.email.toLowerCase().trim();
    const existing = await this.prisma.user.findUnique({ where: { email } });
    if (existing) {
      throw new ConflictException('An account with this email already exists');
    }

    // Only allow STUDENT or INSTRUCTOR during public self-registration
    const safeRole: Role = dto.role === Role.INSTRUCTOR ? Role.INSTRUCTOR : Role.STUDENT;
    const passwordHash = await bcrypt.hash(dto.password, 10);

    const user = await this.prisma.user.create({
      data: {
        name: dto.name.trim(),
        email,
        passwordHash,
        role: safeRole,
        userSkills:
          dto.skillIds && dto.skillIds.length > 0
            ? {
                create: Array.from(new Set(dto.skillIds)).map((skillId) => ({
                  skillId,
                  proficiency: 2,
                  source: 'SELF',
                })),
              }
            : undefined,
      },
      include: {
        userSkills: { include: { skill: true } },
        targetCareer: true,
      },
    });

    const accessToken = this.signToken(user.id, user.email, user.role);
    return {
      accessToken,
      user: this.sanitizeUser(user),
    };
  }

  async login(dto: LoginDto) {
    const email = dto.email.toLowerCase().trim();
    const user = await this.prisma.user.findUnique({
      where: { email },
      include: {
        userSkills: { include: { skill: true } },
        targetCareer: true,
      },
    });

    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const valid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!valid) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const accessToken = this.signToken(user.id, user.email, user.role);
    return {
      accessToken,
      user: this.sanitizeUser(user),
    };
  }

  async getMe(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        userSkills: { include: { skill: true }, orderBy: { proficiency: 'desc' } },
        targetCareer: true,
        _count: {
          select: {
            enrollments: true,
            certificates: true,
            coursesCreated: true,
          },
        },
      },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return this.sanitizeUser(user);
  }

  private signToken(userId: string, email: string, role: Role): string {
    return this.jwtService.sign({ sub: userId, email, role });
  }

  private sanitizeUser<T extends { passwordHash?: string }>(user: T) {
    const { passwordHash: _removed, ...rest } = user;
    return rest;
  }
}
