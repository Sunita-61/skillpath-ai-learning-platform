'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Search,
  Sparkles,
  Compass,
  Award,
  BarChart3,
  ArrowRight,
  Briefcase,
  CheckCircle2,
} from 'lucide-react';
import { careersApi, recommendationsApi } from '@/lib/api';
import { CareerPathSummary, Course } from '@/types';
import { CourseCard } from '@/components/CourseCard';

export default function HomePage() {
  const router = useRouter();
  const [search, setSearch] = useState('');
  const [trending, setTrending] = useState<Course[]>([]);
  const [careers, setCareers] = useState<CareerPathSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      recommendationsApi.trending(6).catch(() => ({ data: [] })),
      careersApi.list().catch(() => ({ data: [] })),
    ])
      .then(([trendRes, careerRes]) => {
        setTrending(trendRes.data || []);
        setCareers(careerRes.data || []);
      })
      .finally(() => setLoading(false));
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    router.push(search.trim() ? `/courses?search=${encodeURIComponent(search.trim())}` : '/courses');
  };

  return (
    <div className="space-y-16 pb-16">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-24">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full bg-indigo-500/20 px-3.5 py-1.5 text-xs font-semibold text-indigo-200 ring-1 ring-indigo-400/30">
              <Sparkles className="h-3.5 w-3.5" />
              Hybrid AI Recommendations • TF-IDF + Collaborative Filtering + Skill-Gap Engine
            </div>
            <h1 className="mt-5 text-4xl font-extrabold tracking-tight sm:text-5xl lg:text-6xl">
              Learn Smarter. Close Your{' '}
              <span className="text-indigo-400">Career Skill Gaps</span> Faster.
            </h1>
            <p className="mt-5 text-lg text-slate-300 leading-relaxed">
              SkillPath AI combines interactive courses, hands-on quizzes, and verified PDF
              certificates with a real-time Python ML recommendation engine tailored to your target
              career path.
            </p>

            <form onSubmit={handleSearch} className="mt-8 flex flex-col sm:flex-row gap-3 max-w-2xl">
              <div className="relative flex-1">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search React, NestJS, Docker, Machine Learning, SQL..."
                  className="w-full rounded-xl border border-slate-700 bg-white/10 py-3.5 pl-12 pr-4 text-sm text-white placeholder:text-slate-400 backdrop-blur-sm focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-400/40"
                />
              </div>
              <button
                type="submit"
                className="rounded-xl bg-indigo-600 px-6 py-3.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-500 transition-colors"
              >
                Explore Courses
              </button>
            </form>

            <div className="mt-8 flex flex-wrap gap-6 text-sm text-slate-300">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                Personalized Hybrid AI Engine
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                Career Skill-Gap Radar Analytics
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                Verifiable PDF Certificates
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Value Pillars */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {[
            {
              icon: Sparkles,
              title: 'Hybrid AI Recommendations',
              desc: 'Python FastAPI + Scikit-Learn combines TF-IDF cosine similarity, user-item collaborative filtering, and career skill gaps.',
              color: 'bg-indigo-50 text-indigo-600',
            },
            {
              icon: Compass,
              title: 'Career Skill-Gap Analysis',
              desc: 'Pick a target role, visualize acquired vs. missing competencies, and get an optimal course roadmap to close every gap.',
              color: 'bg-emerald-50 text-emerald-600',
            },
            {
              icon: Award,
              title: 'Quizzes, Analytics & Certificates',
              desc: 'Track lesson progress, pass interactive assessments with explanations, monitor Recharts analytics, and download PDF certificates.',
              color: 'bg-violet-50 text-violet-600',
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
              >
                <div className={`inline-flex h-11 w-11 items-center justify-center rounded-xl ${item.color}`}>
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-lg font-bold text-slate-900">{item.title}</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">{item.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Trending Courses */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Popular Courses</h2>
            <p className="text-sm text-slate-600 mt-1">
              Top-rated career-ready courses across Full-Stack, AI/ML, Data Science &amp; Cloud
            </p>
          </div>
          <Link
            href="/courses"
            className="inline-flex items-center gap-1 text-sm font-semibold text-indigo-600 hover:text-indigo-700"
          >
            View all courses <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-80 animate-pulse rounded-2xl bg-slate-200" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {trending.map((course) => (
              <CourseCard key={course.id} course={course} />
            ))}
          </div>
        )}
      </section>

      {/* Career Paths */}
      {careers.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
            <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-indigo-600">
                  <Briefcase className="h-4 w-4" /> Career Tracks
                </div>
                <h2 className="mt-1 text-2xl font-bold text-slate-900">
                  Target a Role &amp; Analyze Your Skill Gap
                </h2>
              </div>
              <Link
                href="/career"
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                <BarChart3 className="h-4 w-4" />
                Open Skill-Gap Analyzer
              </Link>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {careers.slice(0, 5).map((career) => (
                <div
                  key={career.id}
                  className="rounded-xl border border-slate-200 p-5 hover:border-indigo-300 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-bold text-slate-900">{career.title}</h3>
                    <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                      {career.demandLevel}
                    </span>
                  </div>
                  <p className="mt-2 text-xs text-slate-600 line-clamp-2">{career.description}</p>
                  {career.averageSalary && (
                    <div className="mt-3 text-xs font-semibold text-indigo-700">
                      Est. Salary: {career.averageSalary}
                    </div>
                  )}
                  <div className="mt-3 flex flex-wrap gap-1">
                    {(career.requiredSkills || []).slice(0, 5).map((s) => (
                      <span
                        key={s.skillId}
                        className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700"
                      >
                        {s.name}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
