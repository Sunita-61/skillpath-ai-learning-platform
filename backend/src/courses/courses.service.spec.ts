import { NotFoundException } from '@nestjs/common';
import { CoursesService } from './courses.service';

describe('CoursesService Security & Ownership', () => {
  let service: CoursesService;
  let prismaMock: any;

  beforeEach(() => {
    prismaMock = {
      course: { findUnique: jest.fn() },
      module: { findUnique: jest.fn(), delete: jest.fn() },
      lesson: { findUnique: jest.fn(), delete: jest.fn() },
      enrollment: { findUnique: jest.fn() },
    };
    service = new CoursesService(prismaMock);
  });

  it('prevents cross-course IDOR when deleting a module belonging to another course', async () => {
    prismaMock.course.findUnique.mockResolvedValue({ id: 'course-A', instructorId: 'inst-A' });
    prismaMock.module.findUnique.mockResolvedValue({ id: 'mod-B', courseId: 'course-B' });

    await expect(
      service.deleteModule('course-A', 'mod-B', {
        id: 'inst-A',
        email: 'a@skillpath.ai',
        role: 'INSTRUCTOR',
        name: 'Inst A',
      }),
    ).rejects.toThrow(NotFoundException);

    expect(prismaMock.module.delete).not.toHaveBeenCalled();
  });

  it('prevents cross-course IDOR when deleting a lesson belonging to another course', async () => {
    prismaMock.course.findUnique.mockResolvedValue({ id: 'course-A', instructorId: 'inst-A' });
    prismaMock.lesson.findUnique.mockResolvedValue({
      id: 'lesson-B',
      module: { courseId: 'course-B' },
    });

    await expect(
      service.deleteLesson('course-A', 'lesson-B', {
        id: 'inst-A',
        email: 'a@skillpath.ai',
        role: 'INSTRUCTOR',
        name: 'Inst A',
      }),
    ).rejects.toThrow(NotFoundException);

    expect(prismaMock.lesson.delete).not.toHaveBeenCalled();
  });

  it('blocks non-owners from viewing DRAFT courses via findOne', async () => {
    prismaMock.course.findUnique.mockResolvedValue({
      id: 'draft-1',
      status: 'DRAFT',
      instructorId: 'inst-A',
      quizzes: [],
      modules: [],
      reviews: [],
      courseSkills: [],
      _count: { enrollments: 0, quizzes: 0 },
    });
    prismaMock.enrollment.findUnique.mockResolvedValue(null);

    await expect(
      service.findOne('draft-1', {
        id: 'student-1',
        email: 's@skillpath.ai',
        role: 'STUDENT',
        name: 'Student',
      }),
    ).rejects.toThrow(NotFoundException);
  });
});
