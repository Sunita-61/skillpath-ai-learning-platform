import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { Role } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CertificatesService } from '../certificates/certificates.service';
import { CreateQuizDto, SubmitQuizDto } from './dto/quizzes.dto';
import { AuthUser } from '../common/decorators/current-user.decorator';

@Injectable()
export class QuizzesService {
  constructor(
    private prisma: PrismaService,
    private certificatesService: CertificatesService,
  ) {}

  async createQuiz(courseId: string, dto: CreateQuizDto, user: AuthUser) {
    const course = await this.prisma.course.findUnique({ where: { id: courseId } });
    if (!course) throw new NotFoundException('Course not found');
    if (user.role !== Role.ADMIN && course.instructorId !== user.id) {
      throw new ForbiddenException('Only the course instructor or an admin can add quizzes');
    }
    if (!dto.questions || dto.questions.length === 0) {
      throw new BadRequestException('A quiz must have at least one question');
    }
    for (const q of dto.questions) {
      if (!q.options || q.options.length < 2) {
        throw new BadRequestException('Each quiz question must have at least 2 options');
      }
      if (q.correctIndex < 0 || q.correctIndex >= q.options.length) {
        throw new BadRequestException('correctIndex must be within the range of question options');
      }
    }

    return this.prisma.quiz.create({
      data: {
        courseId,
        title: dto.title.trim(),
        description: dto.description?.trim(),
        passingScore: dto.passingScore ?? 70,
        questions: {
          create: dto.questions.map((q, idx) => ({
            question: q.question,
            options: q.options,
            correctIndex: q.correctIndex,
            explanation: q.explanation,
            order: idx + 1,
          })),
        },
      },
      include: { questions: { orderBy: { order: 'asc' } } },
    });
  }

  async deleteQuiz(quizId: string, user: AuthUser) {
    const quiz = await this.prisma.quiz.findUnique({
      where: { id: quizId },
      include: { course: true },
    });
    if (!quiz) throw new NotFoundException('Quiz not found');
    if (user.role !== Role.ADMIN && quiz.course.instructorId !== user.id) {
      throw new ForbiddenException('Insufficient permissions to delete this quiz');
    }
    await this.prisma.quiz.delete({ where: { id: quizId } });
    return { deleted: true, id: quizId };
  }

  async getQuiz(quizId: string, user: AuthUser) {
    const quiz = await this.prisma.quiz.findUnique({
      where: { id: quizId },
      include: {
        course: { select: { id: true, title: true, instructorId: true } },
        questions: { orderBy: { order: 'asc' } },
      },
    });
    if (!quiz) throw new NotFoundException('Quiz not found');

    const revealAnswers = user.role === Role.ADMIN || quiz.course.instructorId === user.id;

    if (!revealAnswers) {
      const enrollment = await this.prisma.enrollment.findUnique({
        where: { userId_courseId: { userId: user.id, courseId: quiz.courseId } },
      });
      if (!enrollment) {
        throw new ForbiddenException('You must be enrolled in this course to access its quiz');
      }
    }

    return {
      id: quiz.id,
      courseId: quiz.courseId,
      title: quiz.title,
      description: quiz.description,
      passingScore: quiz.passingScore,
      questions: quiz.questions.map((q) => {
        if (revealAnswers) return q;
        const { correctIndex: _hidden, explanation: _exp, ...safe } = q;
        return safe;
      }),
    };
  }

  async submitQuiz(quizId: string, userId: string, dto: SubmitQuizDto) {
    const quiz = await this.prisma.quiz.findUnique({
      where: { id: quizId },
      include: { questions: { orderBy: { order: 'asc' } } },
    });
    if (!quiz) throw new NotFoundException('Quiz not found');
    if (quiz.questions.length === 0) {
      throw new BadRequestException('This quiz has no questions');
    }

    const enrollment = await this.prisma.enrollment.findUnique({
      where: { userId_courseId: { userId, courseId: quiz.courseId } },
    });
    if (!enrollment) {
      throw new ForbiddenException('You must be enrolled in this course to submit its quiz');
    }

    let correctCount = 0;
    const feedback = quiz.questions.map((q) => {
      const selectedIndex = dto.answers?.[q.id];
      const isCorrect = selectedIndex === q.correctIndex;
      if (isCorrect) correctCount += 1;

      return {
        questionId: q.id,
        question: q.question,
        options: q.options,
        selectedIndex: selectedIndex ?? null,
        correctIndex: q.correctIndex,
        isCorrect,
        explanation: q.explanation,
      };
    });

    const score = Math.round((correctCount / quiz.questions.length) * 100);
    const passed = score >= quiz.passingScore;

    const attempt = await this.prisma.quizAttempt.create({
      data: {
        userId,
        quizId,
        score,
        passed,
        answers: dto.answers,
      },
    });

    let courseCompletion: any = null;
    if (passed) {
      courseCompletion = await this.certificatesService.checkAndAwardCourseCompletion(
        userId,
        quiz.courseId,
      );
    }

    return {
      attemptId: attempt.id,
      quizId,
      score,
      passingScore: quiz.passingScore,
      passed,
      correctCount,
      totalQuestions: quiz.questions.length,
      feedback,
      courseCompletion,
    };
  }

  async getMyAttempts(quizId: string, userId: string) {
    return this.prisma.quizAttempt.findMany({
      where: { quizId, userId },
      orderBy: { attemptedAt: 'desc' },
    });
  }
}
