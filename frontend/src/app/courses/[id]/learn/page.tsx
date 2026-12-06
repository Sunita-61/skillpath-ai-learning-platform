'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import {
  CheckCircle2,
  Circle,
  PlayCircle,
  FileText,
  Award,
  ClipboardCheck,
  ArrowLeft,
  ChevronRight,
} from 'lucide-react';
import { coursesApi, enrollmentsApi, certificatesApi } from '@/lib/api';
import { Course, Lesson } from '@/types';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { QuizPlayer } from '@/components/QuizPlayer';
import { CertificateCard } from '@/components/CertificateCard';
import { useToast } from '@/components/Toast';

export default function CourseLearnPage() {
  const params = useParams();
  const courseId = String(params.id);
  const { showToast } = useToast();

  const [course, setCourse] = useState<Course | null>(null);
  const [progress, setProgress] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<'lesson' | 'quiz' | 'certificate'>('lesson');
  const [activeLesson, setActiveLesson] = useState<Lesson | null>(null);
  const [activeQuizIndex, setActiveQuizIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [toggling, setToggling] = useState(false);

  const isSafeHttpsUrl = (url?: string | null): boolean => {
    if (!url) return false;
    try {
      const parsed = new URL(url);
      return parsed.protocol === 'https:';
    } catch {
      return false;
    }
  };

  const loadCourseAndProgress = useCallback(async () => {
    try {
      setErrorMsg(null);
      const [courseRes, progRes] = await Promise.all([
        coursesApi.getOne(courseId),
        enrollmentsApi.progress(courseId),
      ]);
      setCourse(courseRes.data);
      setProgress(progRes.data);

      const allLessons: Lesson[] = (courseRes.data.modules || []).flatMap((m: any) => m.lessons || []);
      setActiveLesson((prev) => prev || allLessons[0] || null);
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Could not load course player. Make sure you are enrolled in this course.';
      setErrorMsg(msg);
      showToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  }, [courseId, showToast]);

  useEffect(() => {
    loadCourseAndProgress();
  }, [loadCourseAndProgress]);

  const allLessons: Lesson[] = (course?.modules || []).flatMap((m) => m.lessons || []);
  const completedIds = new Set<string>(progress?.completedLessonIds || []);

  const handleToggleLesson = async (lessonId: string) => {
    setToggling(true);
    try {
      const res = await enrollmentsApi.toggleLesson(courseId, lessonId);
      await loadCourseAndProgress();
      if (res.data.certificate) {
        showToast('Course completed! Your certificate has been issued!', 'success');
      } else {
        showToast(
          res.data.completed ? 'Lesson marked as complete' : 'Lesson marked as incomplete',
          'info',
        );
      }
    } catch {
      showToast('Failed to update lesson progress', 'error');
    } finally {
      setToggling(false);
    }
  };

  const goToNextLesson = () => {
    if (!activeLesson) return;
    const idx = allLessons.findIndex((l) => l.id === activeLesson.id);
    if (idx >= 0 && idx < allLessons.length - 1) {
      setActiveLesson(allLessons[idx + 1]);
    } else if ((course?.quizzes?.length || 0) > 0) {
      setActiveTab('quiz');
    }
  };

  const handleClaimCertificate = async () => {
    try {
      await certificatesApi.issue(courseId);
      showToast('Certificate issued!', 'success');
      await loadCourseAndProgress();
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Not yet eligible for certificate', 'error');
    }
  };

  return (
    <ProtectedRoute>
      {loading ? (
        <div className="mx-auto max-w-7xl px-4 py-12">
          <div className="h-96 animate-pulse rounded-2xl bg-slate-200" />
        </div>
      ) : errorMsg || !course ? (
        <div className="mx-auto max-w-xl px-4 py-20 text-center">
          <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm space-y-4">
            <h1 className="text-xl font-bold text-slate-900">Unable to Open Course Player</h1>
            <p className="text-sm text-slate-600">{errorMsg || 'Course not found.'}</p>
            <Link
              href={`/courses/${courseId}`}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              <ArrowLeft className="h-4 w-4" /> View Course Details &amp; Enroll
            </Link>
          </div>
        </div>
      ) : (
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 space-y-6">
          {/* Header Bar */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div>
              <Link
                href={`/courses/${courseId}`}
                className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Back to course details
              </Link>
              <h1 className="mt-1 text-xl font-bold text-slate-900">{course.title}</h1>
            </div>

            <div className="flex items-center gap-4">
              <div className="w-44">
                <div className="flex justify-between text-xs font-semibold text-slate-600 mb-1">
                  <span>Progress</span>
                  <span>{Math.round(progress?.progressPercent || 0)}%</span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-indigo-600 transition-all"
                    style={{ width: `${Math.min(100, progress?.progressPercent || 0)}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Tabs */}
          <div className="flex gap-2 border-b border-slate-200 pb-3">
            <button
              onClick={() => setActiveTab('lesson')}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold ${
                activeTab === 'lesson'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              <PlayCircle className="h-4 w-4" /> Lessons ({progress?.completedLessons || 0}/{progress?.totalLessons || 0})
            </button>
            <button
              onClick={() => setActiveTab('quiz')}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold ${
                activeTab === 'quiz'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              <ClipboardCheck className="h-4 w-4" /> Course Quiz
            </button>
            <button
              onClick={() => setActiveTab('certificate')}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold ${
                activeTab === 'certificate'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
              }`}
            >
              <Award className="h-4 w-4" /> Certificate
            </button>
          </div>

          {activeTab === 'lesson' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Lesson Player */}
              <div className="lg:col-span-8 space-y-5">
                {activeLesson ? (
                  <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-sm">
                    {isSafeHttpsUrl(activeLesson.videoUrl) ? (
                      <div className="aspect-video w-full bg-slate-900">
                        <iframe
                          src={activeLesson.videoUrl!}
                          title={activeLesson.title}
                          className="h-full w-full"
                          sandbox="allow-scripts allow-same-origin allow-presentation"
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                          allowFullScreen
                        />
                      </div>
                    ) : (
                      <div className="bg-gradient-to-r from-indigo-600 to-violet-600 p-8 text-white">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-semibold">
                          <FileText className="h-3.5 w-3.5" /> Interactive Reading Lesson
                        </span>
                        <h2 className="mt-3 text-2xl font-bold">{activeLesson.title}</h2>
                      </div>
                    )}

                    <div className="p-6 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <h2 className="text-xl font-bold text-slate-900">{activeLesson.title}</h2>
                        <span className="text-xs font-medium text-slate-500">
                          {activeLesson.durationMin} min
                        </span>
                      </div>

                      <div className="prose max-w-none text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                        {activeLesson.content}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-100">
                        <button
                          onClick={() => handleToggleLesson(activeLesson.id)}
                          disabled={toggling}
                          className={`inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold transition-colors ${
                            completedIds.has(activeLesson.id)
                              ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-300 hover:bg-emerald-100'
                              : 'bg-indigo-600 text-white hover:bg-indigo-700'
                          }`}
                        >
                          <CheckCircle2 className="h-4 w-4" />
                          {completedIds.has(activeLesson.id)
                            ? 'Completed (Click to Undo)'
                            : 'Mark Lesson Complete'}
                        </button>

                        <button
                          onClick={goToNextLesson}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          Next Step <ChevronRight className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-slate-500">
                    No lessons available yet.
                  </div>
                )}
              </div>

              {/* Curriculum Sidebar */}
              <div className="lg:col-span-4">
                <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-4">
                  <h3 className="font-bold text-slate-900 text-sm">Course Content</h3>
                  {(course.modules || []).map((mod, mIdx) => (
                    <div key={mod.id} className="space-y-1.5">
                      <div className="text-xs font-bold uppercase tracking-wider text-slate-500 px-2">
                        Module {mIdx + 1}: {mod.title}
                      </div>
                      {mod.lessons.map((lesson) => {
                        const isDone = completedIds.has(lesson.id);
                        const isActive = activeLesson?.id === lesson.id;
                        return (
                          <button
                            key={lesson.id}
                            onClick={() => setActiveLesson(lesson)}
                            className={`flex w-full items-start gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm transition-colors ${
                              isActive
                                ? 'bg-indigo-50 text-indigo-900 font-semibold'
                                : 'text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            {isDone ? (
                              <CheckCircle2 className="h-4 w-4 mt-0.5 text-emerald-500 shrink-0" />
                            ) : (
                              <Circle className="h-4 w-4 mt-0.5 text-slate-300 shrink-0" />
                            )}
                            <span className="flex-1 line-clamp-2">{lesson.title}</span>
                            <span className="text-[11px] text-slate-400 shrink-0">
                              {lesson.durationMin}m
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'quiz' && (
            <div className="max-w-3xl space-y-4">
              {course.quizzes && course.quizzes.length > 0 ? (
                <>
                  {course.quizzes.length > 1 && (
                    <div className="flex flex-wrap gap-2">
                      {course.quizzes.map((q, idx) => (
                        <button
                          key={q.id}
                          onClick={() => setActiveQuizIndex(idx)}
                          className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold ${
                            activeQuizIndex === idx
                              ? 'bg-indigo-600 text-white'
                              : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          Quiz {idx + 1}: {q.title}
                        </button>
                      ))}
                    </div>
                  )}
                  <QuizPlayer
                    key={course.quizzes[activeQuizIndex]?.id || course.quizzes[0].id}
                    quiz={course.quizzes[activeQuizIndex] || course.quizzes[0]}
                    onSubmitted={() => {
                      loadCourseAndProgress();
                    }}
                  />
                </>
              ) : (
                <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-slate-600">
                  This course does not have a quiz yet.
                </div>
              )}
            </div>
          )}

          {activeTab === 'certificate' && (
            <div className="max-w-2xl space-y-6">
              {progress?.certificate ? (
                <CertificateCard
                  certificate={{
                    ...progress.certificate,
                    course: {
                      id: course.id,
                      title: course.title,
                      category: course.category,
                      level: course.level,
                      durationHours: course.durationHours,
                      instructor: { name: course.instructor?.name || 'Instructor' },
                    },
                  }}
                />
              ) : (
                <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
                  <h3 className="text-lg font-bold text-slate-900">Certificate Eligibility</h3>
                  <ul className="space-y-2.5 text-sm">
                    <li className="flex items-center gap-2">
                      <CheckCircle2
                        className={`h-5 w-5 ${
                          (progress?.progressPercent || 0) >= 100
                            ? 'text-emerald-500'
                            : 'text-slate-300'
                        }`}
                      />
                      Complete 100% of lessons ({Math.round(progress?.progressPercent || 0)}% done)
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2
                        className={`h-5 w-5 ${
                          progress?.allQuizzesPassed ? 'text-emerald-500' : 'text-slate-300'
                        }`}
                      />
                      Pass all course quizzes ({progress?.allQuizzesPassed ? 'Passed' : 'Pending'})
                    </li>
                  </ul>
                  <button
                    onClick={handleClaimCertificate}
                    className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
                  >
                    Claim Completion Certificate
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </ProtectedRoute>
  );
}
