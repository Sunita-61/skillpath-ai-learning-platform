'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Star,
  Clock,
  Users,
  BookOpen,
  PlayCircle,
  FileText,
  CheckCircle2,
  Sparkles,
  Award,
} from 'lucide-react';
import { coursesApi, enrollmentsApi, recommendationsApi } from '@/lib/api';
import { Course, RecommendationItem } from '@/types';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/components/Toast';
import { CourseCard } from '@/components/CourseCard';

export default function CourseDetailPage() {
  const params = useParams();
  const courseId = String(params.id);
  const router = useRouter();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [course, setCourse] = useState<Course | null>(null);
  const [similar, setSimilar] = useState<RecommendationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [enrolling, setEnrolling] = useState(false);

  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [courseRes, simRes] = await Promise.all([
        coursesApi.getOne(courseId),
        recommendationsApi.similar(courseId, 3).catch(() => ({ data: { recommendations: [] } })),
      ]);
      setCourse(courseRes.data);
      setSimilar(simRes.data?.recommendations || []);
    } catch {
      setCourse(null);
    } finally {
      setLoading(false);
    }
  }, [courseId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleEnroll = async () => {
    if (!user) {
      router.push('/login');
      return;
    }
    setEnrolling(true);
    try {
      await enrollmentsApi.enroll(courseId);
      showToast('Enrolled successfully! Starting course player...', 'success');
      router.push(`/courses/${courseId}/learn`);
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Enrollment failed', 'error');
    } finally {
      setEnrolling(false);
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingReview(true);
    try {
      await coursesApi.addReview(courseId, { rating, comment });
      showToast('Review submitted!', 'success');
      setComment('');
      loadData();
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Failed to submit review', 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-12 space-y-6">
        <div className="h-56 animate-pulse rounded-3xl bg-slate-200" />
        <div className="h-64 animate-pulse rounded-2xl bg-slate-200" />
      </div>
    );
  }

  if (!course) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <h1 className="text-2xl font-bold text-slate-900">Course not found</h1>
        <Link href="/courses" className="mt-4 inline-block text-indigo-600 font-semibold">
          Back to Explore Courses
        </Link>
      </div>
    );
  }

  const isEnrolled = Boolean(course.enrollment);

  return (
    <div className="pb-16 space-y-12">
      {/* Hero Banner */}
      <div className="bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-3 gap-8 items-center">
          <div className="lg:col-span-2 space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-indigo-500/30 px-3 py-1 text-xs font-semibold text-indigo-200">
                {course.category}
              </span>
              <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold uppercase">
                {course.level}
              </span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">{course.title}</h1>
            <p className="text-slate-300 text-base leading-relaxed">{course.description}</p>

            <div className="flex flex-wrap items-center gap-5 text-sm text-slate-300 pt-2">
              <span className="flex items-center gap-1.5 text-amber-400 font-semibold">
                <Star className="h-4 w-4 fill-amber-400" />
                {course.avgRating > 0 ? `${course.avgRating} (${course.reviewCount} reviews)` : 'New Course'}
              </span>
              <span className="flex items-center gap-1.5">
                <Users className="h-4 w-4" />
                {course.enrollmentCount} learners
              </span>
              <span className="flex items-center gap-1.5">
                <Clock className="h-4 w-4" />
                {course.durationHours} hours
              </span>
              <span className="flex items-center gap-1.5">
                <BookOpen className="h-4 w-4" />
                {course.lessonCount} lessons • {course.quizCount} quiz
              </span>
            </div>

            <div className="text-sm text-slate-300">
              Instructor: <strong className="text-white">{course.instructor?.name}</strong>
            </div>
          </div>

          <div className="rounded-2xl bg-white p-6 text-slate-900 shadow-xl space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-slate-600">Course Access</span>
              <span className="rounded-full bg-emerald-100 px-3 py-0.5 text-xs font-bold text-emerald-700">
                FREE
              </span>
            </div>

            {isEnrolled ? (
              <div className="space-y-3">
                <div className="rounded-xl bg-indigo-50 p-3 text-xs font-medium text-indigo-900">
                  Your Progress: <strong>{Math.round(course.enrollment!.progressPercent)}%</strong>
                </div>
                <Link
                  href={`/courses/${course.id}/learn`}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 py-3 text-sm font-semibold text-white hover:bg-indigo-700"
                >
                  <PlayCircle className="h-4 w-4" />
                  Continue Learning
                </Link>
              </div>
            ) : (
              <button
                onClick={handleEnroll}
                disabled={enrolling}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 py-3 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                {enrolling ? 'Enrolling...' : 'Enroll Now'}
              </button>
            )}

            <ul className="space-y-2 text-xs text-slate-600 pt-2 border-t border-slate-100">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                Full access to all modules &amp; lessons
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                Interactive graded quiz with explanations
              </li>
              <li className="flex items-center gap-2">
                <Award className="h-4 w-4 text-indigo-500" />
                Verifiable PDF certificate upon completion
              </li>
            </ul>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
          {/* Skills */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="text-lg font-bold text-slate-900">Skills You Will Gain</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {course.skills.map((skill) => (
                <span
                  key={skill.id}
                  className="rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700"
                >
                  {skill.name}
                </span>
              ))}
            </div>
          </section>

          {/* Curriculum */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
            <h2 className="text-lg font-bold text-slate-900">Course Syllabus</h2>
            <div className="space-y-3">
              {(course.modules || []).map((mod, idx) => (
                <div key={mod.id} className="rounded-xl border border-slate-200 overflow-hidden">
                  <div className="bg-slate-50 px-4 py-3 font-semibold text-sm text-slate-900 flex justify-between">
                    <span>
                      Module {idx + 1}: {mod.title}
                    </span>
                    <span className="text-xs text-slate-500">{mod.lessons.length} lessons</span>
                  </div>
                  <div className="divide-y divide-slate-100">
                    {mod.lessons.map((lesson) => (
                      <div
                        key={lesson.id}
                        className="flex items-center justify-between px-4 py-3 text-sm text-slate-700"
                      >
                        <span className="flex items-center gap-2.5">
                          {lesson.type === 'VIDEO' ? (
                            <PlayCircle className="h-4 w-4 text-indigo-500" />
                          ) : (
                            <FileText className="h-4 w-4 text-emerald-500" />
                          )}
                          {lesson.title}
                        </span>
                        <span className="text-xs text-slate-500">{lesson.durationMin} min</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Reviews */}
          <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-5">
            <h2 className="text-lg font-bold text-slate-900">
              Student Reviews ({course.reviews?.length || 0})
            </h2>

            {isEnrolled && (
              <form
                onSubmit={handleReviewSubmit}
                className="rounded-xl bg-slate-50 p-4 space-y-3 border border-slate-200"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-slate-800">Rate this course</span>
                  <div className="flex gap-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        type="button"
                        key={star}
                        onClick={() => setRating(star)}
                        className="p-0.5"
                      >
                        <Star
                          className={`h-5 w-5 ${
                            star <= rating
                              ? 'fill-amber-400 text-amber-400'
                              : 'text-slate-300'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>
                <textarea
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  rows={2}
                  placeholder="Share what you learned..."
                  className="w-full rounded-lg border border-slate-300 bg-white p-2.5 text-sm focus:border-indigo-500 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={submittingReview}
                  className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
                >
                  {submittingReview ? 'Saving...' : 'Submit Review'}
                </button>
              </form>
            )}

            <div className="space-y-3">
              {(course.reviews || []).map((rev) => (
                <div key={rev.id} className="rounded-xl border border-slate-100 p-4">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-sm text-slate-900">{rev.user.name}</span>
                    <span className="flex items-center gap-1 text-xs font-bold text-amber-600">
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                      {rev.rating}.0
                    </span>
                  </div>
                  {rev.comment && <p className="mt-1.5 text-sm text-slate-600">{rev.comment}</p>}
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Sidebar: Instructor */}
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500">
              About the Instructor
            </h3>
            <div className="mt-3 text-base font-bold text-slate-900">{course.instructor?.name}</div>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              {course.instructor?.bio || 'Industry practitioner and senior educator at SkillPath AI.'}
            </p>
          </div>
        </div>
      </div>

      {/* Similar Courses (TF-IDF + Cosine Similarity) */}
      {similar.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2 mb-5">
            <Sparkles className="h-5 w-5 text-indigo-600" />
            <h2 className="text-2xl font-bold text-slate-900">Similar Courses (AI TF-IDF Match)</h2>
          </div>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {similar.map((item) => (
              <CourseCard
                key={item.courseId}
                course={item.course}
                matchScore={item.score}
                reasons={item.reasons}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
