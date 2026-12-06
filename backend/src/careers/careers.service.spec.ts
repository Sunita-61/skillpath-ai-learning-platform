import { CareersService } from './careers.service';

describe('CareersService', () => {
  let service: CareersService;
  let prismaMock: any;
  let recsMock: any;

  beforeEach(() => {
    prismaMock = {
      user: { findUnique: jest.fn() },
      careerPath: { findUnique: jest.fn(), findFirst: jest.fn() },
    };
    recsMock = {
      getSkillGapRecommendations: jest.fn().mockResolvedValue({
        source: 'ai-service',
        algorithm: 'career-skill-gap-tfidf-coverage',
        recommendations: [{ courseId: 'c-docker', score: 95 }],
      }),
    };
    service = new CareersService(prismaMock, recsMock);
  });

  it('computes ACQUIRED, PARTIAL, MISSING skills and weighted readinessPercent accurately', async () => {
    prismaMock.user.findUnique.mockResolvedValue({
      id: 'u1',
      targetCareerId: 'cp1',
      userSkills: [
        { skillId: 's-ts', proficiency: 4, source: 'COURSE_COMPLETED', skill: { name: 'TypeScript' } },
        { skillId: 's-node', proficiency: 2, source: 'SELF', skill: { name: 'Node.js' } },
      ],
      enrollments: [{ courseId: 'c-react' }],
    });

    prismaMock.careerPath.findUnique.mockResolvedValue({
      id: 'cp1',
      title: 'Full-Stack Software Engineer',
      slug: 'full-stack-software-engineer',
      description: 'Build full stack apps',
      averageSalary: '$140k',
      demandLevel: 'Very High',
      requiredSkills: [
        { skillId: 's-ts', requiredLevel: 4, importance: 'CORE', skill: { name: 'TypeScript', category: 'Prog' } },
        { skillId: 's-node', requiredLevel: 4, importance: 'CORE', skill: { name: 'Node.js', category: 'Backend' } },
        { skillId: 's-docker', requiredLevel: 4, importance: 'RECOMMENDED', skill: { name: 'Docker', category: 'DevOps' } },
      ],
    });

    const result = await service.getSkillGapAnalysis('u1');

    // Weights: TS(4*2=8, earned 8), Node(4*2=8, earned 4), Docker(4*1=4, earned 0) => 12/20 = 60%
    expect(result.readinessPercent).toBe(60);
    expect(result.summary.acquiredCount).toBe(1);
    expect(result.summary.partialCount).toBe(1);
    expect(result.summary.missingCount).toBe(1);
    expect(result.recommendationSource).toBe('ai-service');
    expect(recsMock.getSkillGapRecommendations).toHaveBeenCalledTimes(1);
  });
});
