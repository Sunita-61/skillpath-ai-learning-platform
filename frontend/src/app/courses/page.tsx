'use client';

import React, { Suspense, useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'next/navigation';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { coursesApi, usersApi } from '@/lib/api';
import { Course, Skill } from '@/types';
import { CourseCard } from '@/components/CourseCard';

function CoursesContent() {
  const searchParams = useSearchParams();
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [category, setCategory] = useState('ALL');
  const [level, setLevel] = useState('');
  const [skill, setSkill] = useState('');
  const [sort, setSort] = useState<'popular' | 'rating' | 'newest' | 'duration'>('popular');
  const [page, setPage] = useState(1);

  const [courses, setCourses] = useState<Course[]>([]);
  const [meta, setMeta] = useState({ total: 0, page: 1, limit: 9, totalPages: 1 });
  const [categories, setCategories] = useState<Array<{ category: string; count: number }>>([]);
  const [skills, setSkills] = useState<Skill[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      coursesApi.categories().catch(() => ({ data: [] })),
      usersApi.listSkills().catch(() => ({ data: [] })),
    ]).then(([catRes, skillRes]) => {
      setCategories(catRes.data || []);
      setSkills(skillRes.data || []);
    });
  }, []);

  const loadCourses = useCallback(async () => {
    setLoading(true);
    try {
      const res = await coursesApi.list({
        search: search.trim() || undefined,
        category: category !== 'ALL' ? category : undefined,
        level: level || undefined,
        skill: skill || undefined,
        sort,
        page,
        limit: 9,
      });
      setCourses(res.data.data || []);
      setMeta(res.data.meta || { total: 0, page: 1, limit: 9, totalPages: 1 });
    } catch {
      setCourses([]);
    } finally {
      setLoading(false);
    }
  }, [search, category, level, skill, sort, page]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadCourses();
    }, 200);
    return () => clearTimeout(timer);
  }, [loadCourses]);

  const resetFilters = () => {
    setSearch('');
    setCategory('ALL');
    setLevel('');
    setSkill('');
    setSort('popular');
    setPage(1);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">Explore Courses</h1>
        <p className="mt-1 text-sm text-slate-600">
          Search, filter by skill or difficulty, and enroll in hands-on courses.
        </p>
      </div>

      {/* Filter Bar */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search courses, topics, or skills..."
              className="w-full rounded-xl border border-slate-300 py-2.5 pl-10 pr-4 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
            />
          </div>

          <select
            value={level}
            onChange={(e) => {
              setLevel(e.target.value);
              setPage(1);
            }}
            className="md:col-span-2 rounded-xl border border-slate-300 px-3 py-2.5 text-sm bg-white"
          >
            <option value="">All Levels</option>
            <option value="BEGINNER">Beginner</option>
            <option value="INTERMEDIATE">Intermediate</option>
            <option value="ADVANCED">Advanced</option>
          </select>

          <select
            value={skill}
            onChange={(e) => {
              setSkill(e.target.value);
              setPage(1);
            }}
            className="md:col-span-3 rounded-xl border border-slate-300 px-3 py-2.5 text-sm bg-white"
          >
            <option value="">All Skills</option>
            {skills.map((s) => (
              <option key={s.id} value={s.name}>
                {s.name}
              </option>
            ))}
          </select>

          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as any)}
            className="md:col-span-2 rounded-xl border border-slate-300 px-3 py-2.5 text-sm bg-white"
          >
            <option value="popular">Most Popular</option>
            <option value="rating">Highest Rated</option>
            <option value="newest">Newest</option>
            <option value="duration">Shortest First</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
          <div className="flex flex-wrap items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-slate-400 mr-1" />
            <button
              onClick={() => {
                setCategory('ALL');
                setPage(1);
              }}
              className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                category === 'ALL'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              All Categories
            </button>
            {categories.map((c) => (
              <button
                key={c.category}
                onClick={() => {
                  setCategory(c.category);
                  setPage(1);
                }}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                  category === c.category
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {c.category} ({c.count})
              </button>
            ))}
          </div>

          {(search || category !== 'ALL' || level || skill) && (
            <button
              onClick={resetFilters}
              className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:underline"
            >
              <X className="h-3.5 w-3.5" /> Reset filters
            </button>
          )}
        </div>
      </div>

      {/* Results */}
      <div className="text-sm text-slate-600">
        Showing <strong className="text-slate-900">{courses.length}</strong> of{' '}
        <strong className="text-slate-900">{meta.total}</strong> courses
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-80 animate-pulse rounded-2xl bg-slate-200" />
          ))}
        </div>
      ) : courses.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <p className="text-slate-700 font-semibold">No courses match your filters.</p>
          <button
            onClick={resetFilters}
            className="mt-3 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            Clear all filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {courses.map((course) => (
            <CourseCard key={course.id} course={course} />
          ))}
        </div>
      )}

      {meta.totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-4">
          <button
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium disabled:opacity-40"
          >
            Previous
          </button>
          <span className="text-sm text-slate-600">
            Page {page} of {meta.totalPages}
          </span>
          <button
            disabled={page >= meta.totalPages}
            onClick={() => setPage((p) => p + 1)}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium disabled:opacity-40"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}

export default function CoursesPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-12">
          <div className="h-12 w-64 animate-pulse rounded-xl bg-slate-200" />
        </div>
      }
    >
      <CoursesContent />
    </Suspense>
  );
}
