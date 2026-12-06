import { ConfigService } from '@nestjs/config';
import axios from 'axios';
import { RecommendationsService } from './recommendations.service';

jest.mock('axios');
const mockedAxios = axios as jest.Mocked<typeof axios>;

describe('RecommendationsService', () => {
  let service: RecommendationsService;
  let prismaMock: any;

  beforeEach(() => {
    jest.clearAllMocks();
    prismaMock = {
      course: {
        findMany: jest.fn().mockResolvedValue([
          {
            id: 'c1',
            title: 'React Mastery',
            slug: 'react-mastery',
            shortDescription: 'React',
            description: 'React desc',
            category: 'Web Development',
            level: 'INTERMEDIATE',
            durationHours: 10,
            tags: ['react'],
            instructor: { id: 'i1', name: 'Sarah' },
            courseSkills: [{ skill: { id: 's1', name: 'React', category: 'Frontend' } }],
            reviews: [{ rating: 5 }],
            modules: [{ _count: { lessons: 4 } }],
            _count: { enrollments: 20, quizzes: 1 },
          },
          {
            id: 'c2',
            title: 'Docker DevOps',
            slug: 'docker-devops',
            shortDescription: 'Docker',
            description: 'Docker desc',
            category: 'Cloud & DevOps',
            level: 'INTERMEDIATE',
            durationHours: 12,
            tags: ['docker'],
            instructor: { id: 'i2', name: 'Marcus' },
            courseSkills: [{ skill: { id: 's2', name: 'Docker', category: 'DevOps' } }],
            reviews: [{ rating: 5 }],
            modules: [{ _count: { lessons: 4 } }],
            _count: { enrollments: 15, quizzes: 1 },
          },
        ]),
      },
      enrollment: { findMany: jest.fn().mockResolvedValue([]) },
      review: { findMany: jest.fn().mockResolvedValue([]) },
      quizAttempt: { findMany: jest.fn().mockResolvedValue([]) },
      user: {
        findUnique: jest.fn().mockResolvedValue({
          id: 'u1',
          userSkills: [{ skillId: 's1', proficiency: 4, skill: { name: 'React' } }],
          targetCareer: null,
        }),
      },
    };

    const configService = { get: jest.fn().mockReturnValue('http://localhost:8000') } as unknown as ConfigService;
    service = new RecommendationsService(prismaMock, configService);
  });

  it('calls FastAPI AI service and hydrates returned recommendations', async () => {
    mockedAxios.post.mockResolvedValueOnce({
      data: {
        algorithm: 'hybrid-tfidf-collaborative-skillgap',
        recommendations: [
          {
            courseId: 'c2',
            score: 92.5,
            breakdown: { contentScore: 80, collaborativeScore: 90, skillGapScore: 100, popularityScore: 85 },
            reasons: ['Closes career skill gaps: Docker'],
            coveredMissingSkills: ['Docker'],
            gapClosurePercent: 100,
          },
        ],
      },
    });

    const res = await service.getPersonalized('u1', 'personalized', 4);
    expect(res.source).toBe('ai-service');
    expect(res.recommendations).toHaveLength(1);
    expect(res.recommendations[0].course.title).toBe('Docker DevOps');
    expect(mockedAxios.post).toHaveBeenCalledWith(
      'http://localhost:8000/recommend/personalized',
      expect.objectContaining({ userId: 'u1' }),
      expect.any(Object),
    );
  });

  it('falls back gracefully when AI service is unreachable', async () => {
    mockedAxios.post.mockRejectedValueOnce(new Error('ECONNREFUSED'));

    const res = await service.getPersonalized('u1', 'personalized', 4);
    expect(res.source).toBe('fallback');
    expect(res.recommendations.length).toBeGreaterThan(0);
  });
});
