'use client';

import React from 'react';
import Link from 'next/link';
import { Star, Clock, Users, Sparkles, BookOpen, CheckCircle2 } from 'lucide-react';
import { Course, ScoreBreakdown } from '@/types';

const CATEGORY_ACCENTS: Record<string, string> = {
  'Web Development': 'from-indigo-600 to-blue-600',
  'AI & Machine Learning': 'from-violet-600 to-fuchsia-600',
  'Data Science': 'from-emerald-600 to-teal-600',
  'Cloud & DevOps': 'from-sky-600 to-cyan-600',
  'Software Architecture': 'from-slate-700 to-indigo-700',
};

interface CourseCardProps {
  course: Course;
  matchScore?: number;
  reasons?: string[];
  breakdown?: ScoreBreakdown;
  coveredMissingSkills?: string[];
  progressPercent?: number;
  hrefOverride?: string;
}

export function CourseCard({
  course,
  matchScore,
  reasons,
  breakdown,
  coveredMissingSkills,
  progressPercent,
  hrefOverride,
}: CourseCardProps) {
  const accent = CATEGORY_ACCENTS[course.category] || 'from-indigo-600 to-violet-600';
  const href = hrefOverride || `/courses/${course.id}`;

  return (
    <Link
      href={href}
      className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-md"
    >
      <div className={`relative h-32 bg-gradient-to-br ${accent} p-4 text-white flex flex-col justify-between`}>
        <div className="flex items-center justify-between gap-2">
          <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-medium backdrop-blur-sm">
            {course.category}
          </span>
          <span className="rounded-full bg-black/25 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide">
            {course.level}
          </span>
        </div>

        <div className="flex items-end justify-between">
          <BookOpen className="h-7 w-7 opacity-80" />
          {matchScore !== undefined && (
            <span className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-xs font-bold text-indigo-700 shadow-sm">
              <Sparkles className="h-3.5 w-3.5" />
              {Math.round(matchScore)}% Match
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <h3 className="text-base font-bold text-slate-900 group-hover:text-indigo-600 transition-colors line-clamp-2">
          {course.title}
        </h3>
        <p className="mt-1.5 text-sm text-slate-600 line-clamp-2">
          {course.shortDescription}
        </p>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {(course.skills || []).slice(0, 4).map((skill) => {
            const isMissing = coveredMissingSkills?.some(
              (m) => m.toLowerCase() === skill.name.toLowerCase(),
            );
            return (
              <span
                key={skill.id || skill.name}
                className={`rounded-md px-2 py-0.5 text-xs font-medium ${
                  isMissing
                    ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                    : 'bg-slate-100 text-slate-700'
                }`}
              >
                {isMissing ? `+ ${skill.name}` : skill.name}
              </span>
            );
          })}
        </div>

        {reasons && reasons.length > 0 && (
          <div className="mt-3 rounded-lg bg-indigo-50/70 p-2.5 text-xs text-indigo-900 space-y-1">
            {reasons.slice(0, 2).map((reason, idx) => (
              <div key={idx} className="flex items-start gap-1.5">
                <Sparkles className="h-3.5 w-3.5 mt-0.5 text-indigo-600 shrink-0" />
                <span>{reason}</span>
              </div>
            ))}
            {breakdown && (
              <div className="flex flex-wrap gap-2 pt-1 text-[10px] font-semibold text-indigo-700">
                <span>Content: {Math.round(breakdown.contentScore)}%</span>
                {breakdown.collaborativeScore > 0 && (
                  <span>Collab: {Math.round(breakdown.collaborativeScore)}%</span>
                )}
                {breakdown.skillGapScore > 0 && (
                  <span>Skill-Gap: {Math.round(breakdown.skillGapScore)}%</span>
                )}
              </div>
            )}
          </div>
        )}

        {progressPercent !== undefined && (
          <div className="mt-4">
            <div className="flex items-center justify-between text-xs font-medium text-slate-600 mb-1">
              <span className="flex items-center gap-1">
                {progressPercent >= 100 && (
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                )}
                Progress
              </span>
              <span className="font-semibold text-slate-900">{Math.round(progressPercent)}%</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className={`h-full rounded-full transition-all ${
                  progressPercent >= 100 ? 'bg-emerald-500' : 'bg-indigo-600'
                }`}
                style={{ width: `${Math.min(100, progressPercent)}%` }}
              />
            </div>
          </div>
        )}

        <div className="mt-auto pt-4 flex items-center justify-between border-t border-slate-100 text-xs text-slate-500">
          <span className="truncate font-medium text-slate-700">
            {course.instructor?.name || 'SkillPath Instructor'}
          </span>
          <div className="flex items-center gap-3 shrink-0">
            <span className="flex items-center gap-1 font-semibold text-amber-600">
              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
              {course.avgRating > 0 ? course.avgRating.toFixed(1) : 'New'}
            </span>
            <span className="flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" />
              {course.durationHours}h
            </span>
            <span className="flex items-center gap-1">
              <Users className="h-3.5 w-3.5" />
              {course.enrollmentCount}
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}
