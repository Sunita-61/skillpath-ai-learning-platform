import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { QuizzesService } from './quizzes.service';

describe('QuizzesService', () => {
  let service: QuizzesService;
  let prismaMock: any;
  let certsMock: any;

  beforeEach(() => {
    prismaMock = {
      course: {
        findUnique: jest.fn(),
      },
      enrollment: {
        findUnique: jest.fn(),
      },
      quiz: {
        findUnique: jest.fn(),
        create: jest.fn(),
      },
      quizAttempt: {
        create: jest.fn(),
      },
    };
    certsMock = {
      checkAndAwardCourseCompletion: jest.fn().mockResolvedValue({ completed: true }),
    };
    service = new QuizzesService(prismaMock, certsMock);
  });

  it('strips correctIndex and explanation when an enrolled student fetches a quiz', async () => {
    prismaMock.quiz.findUnique.mockResolvedValue({
      id: 'q1',
      courseId: 'c1',
      title: 'TS Quiz',
      description: 'desc',
      passingScore: 70,
      course: { id: 'c1', title: 'TS', instructorId: 'inst1' },
      questions: [
        {
          id: 'qq1',
          question: 'What is Partial<T>?',
          options: ['A', 'B'],
          correctIndex: 1,
          explanation: 'Makes properties optional',
          order: 1,
        },
      ],
    });
    prismaMock.enrollment.findUnique.mockResolvedValue({ id: 'enr1' });

    const quiz = await service.getQuiz('q1', {
      id: 'student1',
      email: 's@test.com',
      role: 'STUDENT',
      name: 'Student',
    });

    expect((quiz.questions[0] as any).correctIndex).toBeUndefined();
    expect((quiz.questions[0] as any).explanation).toBeUndefined();
  });

  it('rejects unenrolled student attempting to fetch or submit a quiz', async () => {
    prismaMock.quiz.findUnique.mockResolvedValue({
      id: 'q1',
      courseId: 'c1',
      passingScore: 70,
      course: { id: 'c1', title: 'TS', instructorId: 'inst1' },
      questions: [{ id: 'qq1', question: 'Q1', options: ['A', 'B'], correctIndex: 0 }],
    });
    prismaMock.enrollment.findUnique.mockResolvedValue(null);

    await expect(
      service.getQuiz('q1', { id: 'student1', email: 's@test.com', role: 'STUDENT', name: 'Student' }),
    ).rejects.toThrow(ForbiddenException);

    await expect(
      service.submitQuiz('q1', 'student1', { answers: { qq1: 0 } }),
    ).rejects.toThrow(ForbiddenException);
  });

  it('rejects out-of-bounds correctIndex when creating a quiz', async () => {
    prismaMock.course.findUnique.mockResolvedValue({ id: 'c1', instructorId: 'inst1' });

    await expect(
      service.createQuiz(
        'c1',
        {
          title: 'Bad Quiz',
          questions: [{ question: 'Q1', options: ['A', 'B'], correctIndex: 5 }],
        },
        { id: 'inst1', email: 'i@test.com', role: 'INSTRUCTOR', name: 'Inst' },
      ),
    ).rejects.toThrow(BadRequestException);
  });

  it('grades quiz submission, returns explanations, and triggers certificate check on pass', async () => {
    prismaMock.quiz.findUnique.mockResolvedValue({
      id: 'q1',
      courseId: 'c1',
      passingScore: 70,
      questions: [
        { id: 'qq1', question: 'Q1', options: ['A', 'B'], correctIndex: 1, explanation: 'B is right' },
        { id: 'qq2', question: 'Q2', options: ['C', 'D'], correctIndex: 0, explanation: 'C is right' },
      ],
    });
    prismaMock.enrollment.findUnique.mockResolvedValue({ id: 'enr1' });
    prismaMock.quizAttempt.create.mockResolvedValue({ id: 'att1' });

    const res = await service.submitQuiz('q1', 'student1', {
      answers: { qq1: 1, qq2: 0 },
    });

    expect(res.score).toBe(100);
    expect(res.passed).toBe(true);
    expect(res.feedback[0].explanation).toBe('B is right');
    expect(certsMock.checkAndAwardCourseCompletion).toHaveBeenCalledWith('student1', 'c1');
  });
});
