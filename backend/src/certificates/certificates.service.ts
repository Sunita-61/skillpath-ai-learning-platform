import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { randomBytes } from 'crypto';
import PDFDocument from 'pdfkit';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class CertificatesService {
  constructor(private prisma: PrismaService) {}

  private generateCode(): string {
    const year = new Date().getFullYear();
    const rand = randomBytes(5).toString('hex').toUpperCase();
    return `SP-${year}-${rand}`;
  }

  async getMyCertificates(userId: string) {
    return this.prisma.certificate.findMany({
      where: { userId },
      include: {
        course: {
          select: {
            id: true,
            title: true,
            category: true,
            level: true,
            durationHours: true,
            instructor: { select: { name: true } },
            courseSkills: { include: { skill: true } },
          },
        },
        user: { select: { id: true, name: true, email: true } },
      },
      orderBy: { issuedAt: 'desc' },
    });
  }

  async checkAndAwardCourseCompletion(userId: string, courseId: string) {
    const enrollment = await this.prisma.enrollment.findUnique({
      where: { userId_courseId: { userId, courseId } },
    });
    if (!enrollment) return { completed: false, certificate: null };

    const course = await this.prisma.course.findUnique({
      where: { id: courseId },
      include: {
        modules: { include: { lessons: { select: { id: true } } } },
        quizzes: { select: { id: true } },
        courseSkills: true,
      },
    });
    if (!course) return { completed: false, certificate: null };

    const allLessonIds = course.modules.flatMap((m) => m.lessons.map((l) => l.id));
    const completedLessonsCount =
      allLessonIds.length > 0
        ? await this.prisma.lessonProgress.count({
            where: { userId, lessonId: { in: allLessonIds }, completed: true },
          })
        : 0;

    const progressPercent =
      allLessonIds.length > 0
        ? Math.round((completedLessonsCount / allLessonIds.length) * 100)
        : 100;

    let allQuizzesPassed = true;
    for (const quiz of course.quizzes) {
      const passedAttempt = await this.prisma.quizAttempt.findFirst({
        where: { userId, quizId: quiz.id, passed: true },
      });
      if (!passedAttempt) {
        allQuizzesPassed = false;
        break;
      }
    }

    const isCompleted = progressPercent >= 100 && allQuizzesPassed;

    await this.prisma.enrollment.update({
      where: { userId_courseId: { userId, courseId } },
      data: {
        progressPercent,
        completedAt: isCompleted ? enrollment.completedAt || new Date() : null,
        lastAccessedAt: new Date(),
      },
    });

    if (!isCompleted) {
      return { completed: false, progressPercent, allQuizzesPassed, certificate: null };
    }

    // Upgrade student skills earned from completing this course
    for (const cs of course.courseSkills) {
      const existing = await this.prisma.userSkill.findUnique({
        where: { userId_skillId: { userId, skillId: cs.skillId } },
      });
      const newProficiency = Math.max(existing?.proficiency ?? 0, cs.weight);
      await this.prisma.userSkill.upsert({
        where: { userId_skillId: { userId, skillId: cs.skillId } },
        update: { proficiency: newProficiency, source: 'COURSE_COMPLETED' },
        create: {
          userId,
          skillId: cs.skillId,
          proficiency: newProficiency,
          source: 'COURSE_COMPLETED',
        },
      });
    }

    // Issue certificate if not already issued
    let certificate = await this.prisma.certificate.findUnique({
      where: { userId_courseId: { userId, courseId } },
      include: {
        course: { select: { id: true, title: true, instructor: { select: { name: true } } } },
        user: { select: { id: true, name: true } },
      },
    });

    if (!certificate) {
      certificate = await this.prisma.certificate.create({
        data: {
          userId,
          courseId,
          certificateCode: this.generateCode(),
        },
        include: {
          course: { select: { id: true, title: true, instructor: { select: { name: true } } } },
          user: { select: { id: true, name: true } },
        },
      });
    }

    return { completed: true, progressPercent, allQuizzesPassed: true, certificate };
  }

  async issueCertificate(userId: string, courseId: string) {
    const result = await this.checkAndAwardCourseCompletion(userId, courseId);
    if (!result.completed || !result.certificate) {
      throw new BadRequestException(
        'Complete 100% of course lessons and pass all required course quizzes to earn your certificate.',
      );
    }
    return result.certificate;
  }

  async verifyByCode(code: string) {
    const cert = await this.prisma.certificate.findUnique({
      where: { certificateCode: code.trim().toUpperCase() },
      include: {
        user: { select: { name: true } },
        course: {
          select: {
            id: true,
            title: true,
            category: true,
            level: true,
            durationHours: true,
            instructor: { select: { name: true } },
          },
        },
      },
    });

    if (!cert) {
      return { valid: false, certificate: null };
    }

    return {
      valid: true,
      certificate: {
        id: cert.id,
        certificateCode: cert.certificateCode,
        issuedAt: cert.issuedAt,
        studentName: cert.user.name,
        courseTitle: cert.course.title,
        courseCategory: cert.course.category,
        courseLevel: cert.course.level,
        durationHours: cert.course.durationHours,
        instructorName: cert.course.instructor.name,
      },
    };
  }

  async generatePdfBuffer(certificateId: string, requestingUserId: string, role: string): Promise<{ buffer: Buffer; filename: string }> {
    const cert = await this.prisma.certificate.findUnique({
      where: { id: certificateId },
      include: {
        user: { select: { id: true, name: true, email: true } },
        course: {
          select: {
            title: true,
            category: true,
            durationHours: true,
            instructor: { select: { name: true } },
          },
        },
      },
    });

    if (!cert) throw new NotFoundException('Certificate not found');
    if (role !== 'ADMIN' && cert.userId !== requestingUserId) {
      throw new ForbiddenException('You do not have access to download this certificate');
    }

    const buffer = await new Promise<Buffer>((resolve, reject) => {
      const doc = new PDFDocument({
        size: 'A4',
        layout: 'landscape',
        margin: 40,
      });

      const chunks: Buffer[] = [];
      doc.on('data', (chunk) => chunks.push(Buffer.from(chunk)));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      const width = doc.page.width;
      const height = doc.page.height;

      // Decorative double border
      doc.rect(24, 24, width - 48, height - 48).lineWidth(3).stroke('#4F46E5');
      doc.rect(34, 34, width - 68, height - 68).lineWidth(1).stroke('#A5B4FC');

      // Header
      doc
        .font('Helvetica-Bold')
        .fontSize(16)
        .fillColor('#4F46E5')
        .text('SKILLPATH AI  •  ONLINE LEARNING PLATFORM', 0, 75, { align: 'center' });

      doc
        .font('Helvetica-Bold')
        .fontSize(36)
        .fillColor('#0F172A')
        .text('Certificate of Completion', 0, 115, { align: 'center' });

      doc
        .font('Helvetica')
        .fontSize(14)
        .fillColor('#475569')
        .text('This is to proudly certify that', 0, 180, { align: 'center' });

      doc
        .font('Helvetica-Bold')
        .fontSize(30)
        .fillColor('#1E1B4B')
        .text(cert.user.name, 0, 212, { align: 'center' });

      doc
        .font('Helvetica')
        .fontSize(14)
        .fillColor('#475569')
        .text('has successfully completed all lessons and assessments for', 0, 268, { align: 'center' });

      doc
        .font('Helvetica-Bold')
        .fontSize(22)
        .fillColor('#4F46E5')
        .text(cert.course.title, 70, 302, { align: 'center', width: width - 140 });

      doc
        .font('Helvetica')
        .fontSize(12)
        .fillColor('#64748B')
        .text(
          `Track: ${cert.course.category}  •  Duration: ${cert.course.durationHours} Hours`,
          0,
          355,
          { align: 'center' },
        );

      // Divider line
      doc.moveTo(120, 415).lineTo(width - 120, 415).lineWidth(1).stroke('#CBD5E1');

      // Footer metadata
      const issuedDate = new Date(cert.issuedAt).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });

      doc.font('Helvetica-Bold').fontSize(12).fillColor('#0F172A');
      doc.text(cert.course.instructor.name, 120, 435, { width: 200, align: 'center' });
      doc.text(issuedDate, width / 2 - 100, 435, { width: 200, align: 'center' });
      doc.text(cert.certificateCode, width - 320, 435, { width: 200, align: 'center' });

      doc.font('Helvetica').fontSize(10).fillColor('#64748B');
      doc.text('Course Instructor', 120, 455, { width: 200, align: 'center' });
      doc.text('Date Issued', width / 2 - 100, 455, { width: 200, align: 'center' });
      doc.text('Verification Code', width - 320, 455, { width: 200, align: 'center' });

      doc.end();
    });

    return {
      buffer,
      filename: `SkillPath-Certificate-${cert.certificateCode}.pdf`,
    };
  }
}
