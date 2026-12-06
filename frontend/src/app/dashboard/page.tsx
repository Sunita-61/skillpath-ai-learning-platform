'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import {
  BookOpen,
  Award,
  Clock,
  Sparkles,
  CheckCircle2,
  Compass,
  TrendingUp,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  AreaChart,
  Area,
} from 'recharts';
import { analyticsApi, enrollmentsApi, recommendationsApi } from '@/lib/api';
import { RecommendationEnvelope } from '@/types';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { CourseCard } from '@/components/CourseCard';
import { useAuth } from '@/context/AuthContext';

export default function DashboardPage() {
  const { user } = useAuth();
  const [enrollments, setEnrollments] = useState<any[]>([]);
  const [analytics, setAnalytics] = useState<any>(null);
  const [recMode, setRecMode] = useState<'personalized' | 'content-based' | 'collaborative'>('personalized');
  const [recData, setRecData] = useState<RecommendationEnvelope | null>(null);
  const [loading, setLoading] = useState(true);

  const loadRecommendations = useCallback(async (mode: 'personalized' | 'content-based' | 'collaborative') => {
    try {
      const fn =
        mode === 'content-based'
          ? recommendationsApi.contentBased
          : mode === 'collaborative'
            ? recommendationsApi.collaborative
            : recommendationsApi.personalized;
      const res = await fn(6);
      setRecData(res.data);
    } catch {
      setRecData(null);
    }
  }, []);

  useEffect(() => {
    if (!user) return;
    Promise.all([
      enrollmentsApi.my().catch(() => ({ data: [] })),
      analyticsApi.student().catch(() => ({ data: null })),
      loadRecommendations('personalized'),
    ])
      .then(([enrRes, anRes]) => {
        setEnrollments(enrRes.data || []);
        setAnalytics(anRes.data);
      })
      .finally(() => setLoading(false));
  }, [user, loadRecommendations]);

  const handleModeChange = (mode: 'personalized' | 'content-based' | 'collaborative') => {
    setRecMode(mode);
    loadRecommendations(mode);
  };

  return (
    <ProtectedRoute>
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-10">
        {/* Welcome Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-slate-900">
              Welcome back, {user?.name?.split(' ')[0]}
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              {user?.targetCareer
                ? `Target Career Goal: ${user.targetCareer.title}`
                : 'Select a target career goal to unlock personalized skill-gap recommendations.'}
            </p>
          </div>
          <div className="flex gap-2">
            <Link
              href="/career"
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              <Compass className="h-4 w-4" /> Skill-Gap Analyzer
            </Link>
            <Link
              href="/courses"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Browse Courses
            </Link>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[
            {
              label: 'Enrolled Courses',
              value: analytics?.kpis?.enrolledCount ?? enrollments.length,
              icon: BookOpen,
              color: 'text-indigo-600 bg-indigo-50',
            },
            {
              label: 'Avg. Progress',
              value: `${analytics?.kpis?.avgProgress ?? 0}%`,
              icon: TrendingUp,
              color: 'text-emerald-600 bg-emerald-50',
            },
            {
              label: 'Hours Learned',
              value: `${analytics?.kpis?.estimatedHoursLearned ?? 0}h`,
              icon: Clock,
              color: 'text-sky-600 bg-sky-50',
            },
            {
              label: 'Certificates Earned',
              value: analytics?.kpis?.certificatesCount ?? 0,
              icon: Award,
              color: 'text-violet-600 bg-violet-50',
            },
          ].map((kpi) => {
            const Icon = kpi.icon;
            return (
              <div key={kpi.label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    {kpi.label}
                  </span>
                  <span className={`rounded-lg p-2 ${kpi.color}`}>
                    <Icon className="h-4 w-4" />
                  </span>
                </div>
                <div className="mt-3 text-2xl font-extrabold text-slate-900">{kpi.value}</div>
              </div>
            );
          })}
        </div>

        {/* Continue Learning */}
        <section className="space-y-4">
          <h2 className="text-xl font-bold text-slate-900">Continue Learning</h2>
          {loading ? (
            <div className="h-48 animate-pulse rounded-2xl bg-slate-200" />
          ) : enrollments.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
              <p className="text-slate-600 text-sm">You haven&apos;t enrolled in any courses yet.</p>
              <Link
                href="/courses"
                className="mt-3 inline-block rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white"
              >
                Explore Course Catalog
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {enrollments.map((enr) => (
                <CourseCard
                  key={enr.id}
                  course={enr.course}
                  progressPercent={enr.progressPercent}
                  hrefOverride={`/courses/${enr.courseId}/learn`}
                />
              ))}
            </div>
          )}
        </section>

        {/* AI Personalized Recommendations */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-indigo-600" />
                <h2 className="text-xl font-bold text-slate-900">AI-Powered Recommendations</h2>
                {recData && (
                  <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700">
                    {recData.source === 'ai-service' ? `Python ML: ${recData.algorithm}` : 'Fallback Engine'}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-600 mt-0.5">
                Switch between Hybrid, Content-Based (TF-IDF), and Collaborative Filtering models
              </p>
            </div>

            <div className="flex rounded-xl border border-slate-200 bg-white p-1 text-xs font-semibold">
              {[
                { key: 'personalized', label: 'Hybrid AI' },
                { key: 'content-based', label: 'Content (TF-IDF)' },
                { key: 'collaborative', label: 'Collaborative' },
              ].map((tab) => (
                <button
                  key={tab.key}
                  onClick={() => handleModeChange(tab.key as any)}
                  className={`rounded-lg px-3 py-1.5 transition-colors ${
                    recMode === tab.key
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {(recData?.recommendations || []).map((rec) => (
              <CourseCard
                key={rec.courseId}
                course={rec.course}
                matchScore={rec.score}
                reasons={rec.reasons}
                breakdown={rec.breakdown}
                coveredMissingSkills={rec.coveredMissingSkills}
              />
            ))}
          </div>
        </section>

        {/* Learning Analytics (Recharts) */}
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="text-base font-bold text-slate-900 mb-4">
              Average Progress by Category (%)
            </h3>
            <div className="h-64 w-full">
              {analytics?.progressByCategory?.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.progressByCategory}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="category" tick={{ fontSize: 11 }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="avgProgress" name="Avg Progress %" fill="#4f46e5" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-full items-center justify-center text-sm text-slate-400">
                  Enroll in courses to visualize progress by track
                </div>
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="text-base font-bold text-slate-900 mb-4">
              Recent Quiz Performance (%)
            </h3>
            <div className="h-64 w-full">
              {analytics?.quizHistory?.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={analytics.quizHistory}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Area
                      type="monotone"
                      dataKey="score"
                      name="Quiz Score %"
                      stroke="#10b981"
                      fill="#d1fae5"
                      strokeWidth={2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-full items-center justify-center text-sm text-slate-400">
                  Complete a course quiz to see your score history
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Top Skills */}
        {analytics?.topSkills?.length > 0 && (
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-slate-900">Your Skill Profile</h3>
              <Link href="/profile" className="text-xs font-semibold text-indigo-600 hover:underline">
                Edit Skills
              </Link>
            </div>
            <div className="flex flex-wrap gap-2">
              {analytics.topSkills.map((s: any) => (
                <span
                  key={s.name}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-800"
                >
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                  {s.name}
                  <span className="text-indigo-600">Lvl {s.proficiency}/5</span>
                </span>
              ))}
            </div>
          </section>
        )}
      </div>
    </ProtectedRoute>
  );
}
