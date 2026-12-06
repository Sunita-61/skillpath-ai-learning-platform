'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import {
  Compass,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Sparkles,
  Target,
  Sliders,
} from 'lucide-react';
import {
  ResponsiveContainer,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  Legend,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { careersApi } from '@/lib/api';
import { CareerPathSummary, SkillGapResponse } from '@/types';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { CourseCard } from '@/components/CourseCard';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/components/Toast';

export default function CareerPage() {
  const { user, refreshUser } = useAuth();
  const { showToast } = useToast();

  const [careers, setCareers] = useState<CareerPathSummary[]>([]);
  const [analysis, setAnalysis] = useState<SkillGapResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [selecting, setSelecting] = useState(false);

  const loadAnalysis = useCallback(async (careerId?: string) => {
    setLoading(true);
    try {
      const [listRes, gapRes] = await Promise.all([
        careersApi.list(),
        careersApi.skillGap(careerId),
      ]);
      setCareers(listRes.data || []);
      setAnalysis(gapRes.data);
    } catch {
      showToast('Failed to load career skill-gap analysis', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    if (user) {
      loadAnalysis();
    }
  }, [user, loadAnalysis]);

  const handleSelectGoal = async (careerId: string) => {
    setSelecting(true);
    try {
      const res = await careersApi.selectGoal(careerId);
      setAnalysis(res.data);
      await refreshUser();
      showToast(`Career goal updated to ${res.data.career.title}!`, 'success');
    } catch {
      showToast('Failed to update career goal', 'error');
    } finally {
      setSelecting(false);
    }
  };

  const chartData = (analysis?.skillsBreakdown || []).map((s) => ({
    skill: s.name,
    Current: s.currentLevel,
    Required: s.requiredLevel,
  }));

  return (
    <ProtectedRoute>
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-indigo-600">
              <Compass className="h-4 w-4" /> Career Skill-Gap Engine
            </div>
            <h1 className="mt-1 text-3xl font-bold text-slate-900">
              Career Goals &amp; Skill-Gap Analysis
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Choose your target role, identify missing skills, and follow AI-recommended courses to
              become job-ready.
            </p>
          </div>
          <Link
            href="/profile"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Sliders className="h-4 w-4" /> Update My Skills
          </Link>
        </div>

        {/* Career Goal Selector */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {careers.map((career) => {
            const active = analysis?.career?.id === career.id;
            return (
              <button
                key={career.id}
                disabled={selecting}
                onClick={() => handleSelectGoal(career.id)}
                className={`rounded-2xl border p-4 text-left transition-all ${
                  active
                    ? 'border-indigo-600 bg-indigo-50 ring-2 ring-indigo-600/20'
                    : 'border-slate-200 bg-white hover:border-indigo-300'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <Target className={`h-4 w-4 ${active ? 'text-indigo-600' : 'text-slate-400'}`} />
                  {active && (
                    <span className="rounded-full bg-indigo-600 px-2 py-0.5 text-[10px] font-bold text-white">
                      ACTIVE
                    </span>
                  )}
                </div>
                <div className="mt-2 font-bold text-sm text-slate-900">{career.title}</div>
                {career.averageSalary && (
                  <div className="mt-1 text-[11px] font-medium text-slate-500">
                    {career.averageSalary}
                  </div>
                )}
              </button>
            );
          })}
        </div>

        {loading || !analysis ? (
          <div className="h-80 animate-pulse rounded-2xl bg-slate-200" />
        ) : (
          <>
            {/* Readiness Summary */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="lg:col-span-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm flex flex-col justify-between">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">
                    Role Readiness Score
                  </span>
                  <h2 className="mt-1 text-2xl font-bold text-slate-900">
                    {analysis.career.title}
                  </h2>
                  <p className="mt-2 text-xs text-slate-600 leading-relaxed">
                    {analysis.career.description}
                  </p>
                </div>

                <div className="my-6">
                  <div className="flex items-end justify-between">
                    <span className="text-5xl font-extrabold text-indigo-600">
                      {analysis.readinessPercent}%
                    </span>
                    <span className="text-xs font-semibold text-slate-500">
                      {analysis.summary.acquiredCount}/{analysis.summary.totalRequired} skills mastered
                    </span>
                  </div>
                  <div className="mt-3 h-3 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-indigo-600 to-emerald-500 transition-all"
                      style={{ width: `${analysis.readinessPercent}%` }}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-xl bg-emerald-50 p-3">
                    <div className="text-lg font-extrabold text-emerald-700">
                      {analysis.summary.acquiredCount}
                    </div>
                    <div className="text-[11px] font-semibold text-emerald-700">Acquired</div>
                  </div>
                  <div className="rounded-xl bg-amber-50 p-3">
                    <div className="text-lg font-extrabold text-amber-700">
                      {analysis.summary.partialCount}
                    </div>
                    <div className="text-[11px] font-semibold text-amber-700">Level Up</div>
                  </div>
                  <div className="rounded-xl bg-rose-50 p-3">
                    <div className="text-lg font-extrabold text-rose-700">
                      {analysis.summary.missingCount}
                    </div>
                    <div className="text-[11px] font-semibold text-rose-700">Missing</div>
                  </div>
                </div>
              </div>

              {/* Radar & Bar Charts */}
              <div className="lg:col-span-8 grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <h3 className="text-sm font-bold text-slate-900 mb-2">
                    Skill Radar (Current vs. Required)
                  </h3>
                  <div className="h-72 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <RadarChart data={chartData}>
                        <PolarGrid stroke="#e2e8f0" />
                        <PolarAngleAxis dataKey="skill" tick={{ fontSize: 10 }} />
                        <PolarRadiusAxis domain={[0, 5]} tick={{ fontSize: 10 }} />
                        <Radar
                          name="Required"
                          dataKey="Required"
                          stroke="#94a3b8"
                          fill="#cbd5e1"
                          fillOpacity={0.35}
                        />
                        <Radar
                          name="Current"
                          dataKey="Current"
                          stroke="#4f46e5"
                          fill="#6366f1"
                          fillOpacity={0.5}
                        />
                        <Legend wrapperStyle={{ fontSize: 12 }} />
                      </RadarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <h3 className="text-sm font-bold text-slate-900 mb-2">
                    Competency Gap Breakdown (1–5)
                  </h3>
                  <div className="h-72 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={chartData} layout="vertical" margin={{ left: 20 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                        <XAxis type="number" domain={[0, 5]} tick={{ fontSize: 10 }} />
                        <YAxis dataKey="skill" type="category" width={90} tick={{ fontSize: 10 }} />
                        <Tooltip />
                        <Bar dataKey="Current" fill="#4f46e5" radius={[0, 4, 4, 0]} />
                        <Bar dataKey="Required" fill="#cbd5e1" radius={[0, 4, 4, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            </div>

            {/* Detailed Skill Breakdown */}
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h3 className="text-lg font-bold text-slate-900 mb-4">Required Skills Breakdown</h3>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {analysis.skillsBreakdown.map((item) => (
                  <div
                    key={item.skillId}
                    className={`rounded-xl border p-4 flex items-center justify-between ${
                      item.status === 'ACQUIRED'
                        ? 'border-emerald-200 bg-emerald-50/50'
                        : item.status === 'PARTIAL'
                          ? 'border-amber-200 bg-amber-50/50'
                          : 'border-rose-200 bg-rose-50/50'
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-1.5 font-bold text-sm text-slate-900">
                        {item.status === 'ACQUIRED' && (
                          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                        )}
                        {item.status === 'PARTIAL' && (
                          <AlertTriangle className="h-4 w-4 text-amber-600" />
                        )}
                        {item.status === 'MISSING' && (
                          <XCircle className="h-4 w-4 text-rose-600" />
                        )}
                        {item.name}
                      </div>
                      <div className="mt-1 text-xs text-slate-600">
                        {item.importance} • Level {item.currentLevel}/{item.requiredLevel}
                      </div>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                        item.status === 'ACQUIRED'
                          ? 'bg-emerald-100 text-emerald-800'
                          : item.status === 'PARTIAL'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      {item.status === 'MISSING'
                        ? `Gap -${item.gap}`
                        : item.status === 'PARTIAL'
                          ? `Gap -${item.gap}`
                          : 'Ready'}
                    </span>
                  </div>
                ))}
              </div>
            </section>

            {/* AI Skill-Gap Course Recommendations */}
            <section className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <Sparkles className="h-5 w-5 text-indigo-600" />
                <h2 className="text-xl font-bold text-slate-900">
                  Recommended Courses to Close Your Skill Gaps
                </h2>
                <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700">
                  {analysis.recommendationSource === 'ai-service'
                    ? `Python ML: ${analysis.recommendationAlgorithm}`
                    : 'Fallback'}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {analysis.recommendedCourses.map((rec) => (
                  <CourseCard
                    key={rec.courseId}
                    course={rec.course}
                    matchScore={rec.score}
                    reasons={rec.reasons}
                    coveredMissingSkills={rec.coveredMissingSkills}
                  />
                ))}
              </div>
            </section>
          </>
        )}
      </div>
    </ProtectedRoute>
  );
}
