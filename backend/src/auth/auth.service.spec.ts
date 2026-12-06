import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let authService: AuthService;
  let prismaMock: any;
  let jwtService: JwtService;

  beforeEach(() => {
    prismaMock = {
      user: {
        findUnique: jest.fn(),
        create: jest.fn(),
      },
    };
    jwtService = new JwtService({ secret: 'test-secret' });
    authService = new AuthService(prismaMock, jwtService);
  });

  it('registers a new student and returns a JWT without passwordHash', async () => {
    prismaMock.user.findUnique.mockResolvedValue(null);
    prismaMock.user.create.mockResolvedValue({
      id: 'u1',
      name: 'Test Student',
      email: 'test@skillpath.ai',
      passwordHash: 'hashed',
      role: 'STUDENT',
      userSkills: [],
      targetCareer: null,
    });

    const result = await authService.register({
      name: 'Test Student',
      email: 'Test@SkillPath.ai',
      password: 'Password123!',
    });

    expect(result.accessToken).toBeDefined();
    expect(result.user.email).toBe('test@skillpath.ai');
    expect((result.user as any).passwordHash).toBeUndefined();
  });

  it('throws ConflictException when email already exists', async () => {
    prismaMock.user.findUnique.mockResolvedValue({ id: 'existing' });

    await expect(
      authService.register({
        name: 'Dup',
        email: 'dup@skillpath.ai',
        password: 'Password123!',
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('logs in with valid password and rejects invalid password', async () => {
    const hash = await bcrypt.hash('Password123!', 10);
    prismaMock.user.findUnique.mockResolvedValue({
      id: 'u1',
      name: 'Alex',
      email: 'alex@skillpath.ai',
      passwordHash: hash,
      role: 'STUDENT',
      userSkills: [],
      targetCareer: null,
    });

    const ok = await authService.login({
      email: 'alex@skillpath.ai',
      password: 'Password123!',
    });
    expect(ok.accessToken).toBeTruthy();

    await expect(
      authService.login({
        email: 'alex@skillpath.ai',
        password: 'WrongPassword',
      }),
    ).rejects.toThrow(UnauthorizedException);
  });
});
