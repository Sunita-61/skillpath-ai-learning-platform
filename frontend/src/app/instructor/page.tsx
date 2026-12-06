'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import {
  Plus,
  BookOpen,
  Users,
  Star,
  BarChart3,
  Trash2,
  CheckCircle2,
  ClipboardPlus,
  Pencil,
  Layers,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { analyticsApi, coursesApi, quizzesApi, usersApi } from '@/lib/api';
import { Skill } from '@/types';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/components/Toast';

export default function InstructorPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [tab, setTab] = useState<'courses' | 'create' | 'analytics'>('courses');
  const [myCourses, setMyCourses] = useState<any[]>([]);
  const [analytics, setAnalytics] = useState<any>(null);
  const [skills, setSkills] = useState<Skill[]>([]);
  const [loading, setLoading] = useState(true);

  // Create Course state
  const [title, setTitle] = useState('');
  const [shortDescription, setShortDescription] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Web Development');
  const [level, setLevel] = useState('INTERMEDIATE');
  const [durationHours, setDurationHours] = useState(8);
  const [selectedSkillIds, setSelectedSkillIds] = useState<string[]>([]);
  const [moduleTitle, setModuleTitle] = useState('Module 1: Core Foundations');
  const [lessonTitle, setLessonTitle] = useState('Introduction & Architecture Overview');
  const [lessonContent, setLessonContent] = useState('Welcome to the course! In this lesson we cover core concepts and practical workflows.');
  const [submitting, setSubmitting] = useState(false);

  // Quick add quiz modal state
  const [quizCourseId, setQuizCourseId] = useState<string | null>(null);
  const [quizTitle, setQuizTitle] = useState('Module Knowledge Check');
  const [qText, setQText] = useState('');
  const [opt0, setOpt0] = useState('');
  const [opt1, setOpt1] = useState('');
  const [opt2, setOpt2] = useState('');
  const [opt3, setOpt3] = useState('');
  const [correctIndex, setCorrectIndex] = useState(0);

  // Edit Course modal state
  const [editCourse, setEditCourse] = useState<any | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editShortDesc, setEditShortDesc] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editLevel, setEditLevel] = useState('INTERMEDIATE');

  // Manage Content (Modules & Lessons) modal state
  const [contentCourseId, setContentCourseId] = useState<string | null>(null);
  const [newModTitle, setNewModTitle] = useState('');
  const [targetModId, setTargetModId] = useState('');
  const [newLessonTitle, setNewLessonTitle] = useState('');
  const [newLessonContent, setNewLessonContent] = useState('');
  const [newLessonVideoUrl, setNewLessonVideoUrl] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [cRes, aRes, sRes] = await Promise.all([
        coursesApi.instructorMine(),
        analyticsApi.instructor(),
        usersApi.listSkills(),
      ]);
      setMyCourses(cRes.data || []);
      setAnalytics(aRes.data);
      setSkills(sRes.data || []);
    } catch {
      showToast('Failed to load instructor studio', 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    if (user?.role === 'INSTRUCTOR' || user?.role === 'ADMIN') {
      loadData();
    }
  }, [user, loadData]);

  const handleCreateCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await coursesApi.create({
        title,
        shortDescription,
        description,
        category,
        level,
        durationHours: Number(durationHours),
        skillIds: selectedSkillIds,
        modules: [
          {
            title: moduleTitle,
            lessons: [
              {
                title: lessonTitle,
                content: lessonContent,
                type: 'ARTICLE',
                durationMin: 15,
              },
            ],
          },
        ],
      });
      showToast('Course created and published!', 'success');
      setTitle('');
      setShortDescription('');
      setDescription('');
      setSelectedSkillIds([]);
      setTab('courses');
      loadData();
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Failed to create course', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async (course: any) => {
    const nextStatus = course.status === 'PUBLISHED' ? 'DRAFT' : 'PUBLISHED';
    try {
      await coursesApi.update(course.id, { status: nextStatus });
      showToast(`Course status changed to ${nextStatus}`, 'success');
      loadData();
    } catch {
      showToast('Failed to update status', 'error');
    }
  };

  const handleDeleteCourse = async (id: string) => {
    if (!confirm('Delete this course permanently?')) return;
    try {
      await coursesApi.remove(id);
      showToast('Course deleted', 'info');
      loadData();
    } catch {
      showToast('Failed to delete course', 'error');
    }
  };

  const handleCreateQuiz = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quizCourseId) return;
    try {
      await quizzesApi.create(quizCourseId, {
        title: quizTitle,
        passingScore: 70,
        questions: [
          {
            question: qText,
            options: [opt0, opt1, opt2, opt3],
            correctIndex: Number(correctIndex),
            explanation: `The correct answer is option ${Number(correctIndex) + 1}.`,
          },
        ],
      });
      showToast('Quiz added to course!', 'success');
      setQuizCourseId(null);
      setQText('');
      setOpt0('');
      setOpt1('');
      setOpt2('');
      setOpt3('');
      loadData();
    } catch {
      showToast('Failed to add quiz', 'error');
    }
  };

  const openEditModal = (course: any) => {
    setEditCourse(course);
    setEditTitle(course.title || '');
    setEditShortDesc(course.shortDescription || '');
    setEditDesc(course.description || '');
    setEditLevel(course.level || 'INTERMEDIATE');
  };

  const handleSaveEditCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editCourse) return;
    try {
      await coursesApi.update(editCourse.id, {
        title: editTitle,
        shortDescription: editShortDesc,
        description: editDesc,
        level: editLevel,
      });
      showToast('Course updated successfully!', 'success');
      setEditCourse(null);
      loadData();
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Failed to update course', 'error');
    }
  };

  const activeContentCourse = contentCourseId
    ? myCourses.find((c) => c.id === contentCourseId) || null
    : null;

  const openContentModal = (course: any) => {
    setContentCourseId(course.id);
    setTargetModId(course.modules?.[0]?.id || '');
    setNewModTitle('');
    setNewLessonTitle('');
    setNewLessonContent('');
    setNewLessonVideoUrl('');
  };

  const handleAddModule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contentCourseId || !newModTitle.trim()) return;
    try {
      const res = await coursesApi.addModule(contentCourseId, { title: newModTitle.trim() });
      showToast('Module added!', 'success');
      setNewModTitle('');
      setTargetModId(res.data?.id || targetModId);
      loadData();
    } catch {
      showToast('Failed to add module', 'error');
    }
  };

  const handleAddLesson = async (e: React.FormEvent) => {
    e.preventDefault();
    const modId = targetModId || activeContentCourse?.modules?.[0]?.id;
    if (!contentCourseId || !modId) {
      showToast('Create a module first before adding a lesson', 'error');
      return;
    }
    try {
      await coursesApi.addLesson(contentCourseId, modId, {
        title: newLessonTitle.trim(),
        content: newLessonContent.trim(),
        videoUrl: newLessonVideoUrl.trim() || undefined,
        type: newLessonVideoUrl.trim() ? 'VIDEO' : 'ARTICLE',
        durationMin: 12,
      });
      showToast('Lesson added!', 'success');
      setNewLessonTitle('');
      setNewLessonContent('');
      setNewLessonVideoUrl('');
      loadData();
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Failed to add lesson', 'error');
    }
  };

  const handleDeleteModule = async (moduleId: string) => {
    if (!contentCourseId) return;
    try {
      await coursesApi.deleteModule(contentCourseId, moduleId);
      showToast('Module removed', 'info');
      loadData();
    } catch {
      showToast('Failed to remove module', 'error');
    }
  };

  const handleDeleteLesson = async (lessonId: string) => {
    if (!contentCourseId) return;
    try {
      await coursesApi.deleteLesson(contentCourseId, lessonId);
      showToast('Lesson removed', 'info');
      loadData();
    } catch {
      showToast('Failed to remove lesson', 'error');
    }
  };

  return (
    <ProtectedRoute roles={['INSTRUCTOR', 'ADMIN']}>
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-slate-900">Instructor Studio</h1>
            <p className="mt-1 text-sm text-slate-600">
              Create courses, build quizzes, and track student enrollment and completion analytics.
            </p>
          </div>
          <div className="flex gap-2">
            {[
              { key: 'courses', label: 'My Courses', icon: BookOpen },
              { key: 'create', label: 'Create Course', icon: Plus },
              { key: 'analytics', label: 'Analytics', icon: BarChart3 },
            ].map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.key}
                  onClick={() => setTab(t.key as any)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold ${
                    tab === t.key
                      ? 'bg-indigo-600 text-white'
                      : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <Icon className="h-4 w-4" /> {t.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Summary KPIs */}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[
            { label: 'Total Courses', value: analytics?.kpis?.totalCourses ?? 0, icon: BookOpen },
            { label: 'Total Enrollments', value: analytics?.kpis?.totalEnrollments ?? 0, icon: Users },
            { label: 'Avg Completion', value: `${analytics?.kpis?.avgCompletionRate ?? 0}%`, icon: CheckCircle2 },
            { label: 'Avg Rating', value: analytics?.kpis?.avgRating ?? 0, icon: Star },
          ].map((k) => {
            const Icon = k.icon;
            return (
              <div key={k.label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between text-xs font-semibold uppercase text-slate-500">
                  <span>{k.label}</span>
                  <Icon className="h-4 w-4 text-indigo-600" />
                </div>
                <div className="mt-2 text-2xl font-extrabold text-slate-900">{k.value}</div>
              </div>
            );
          })}
        </div>

        {tab === 'courses' && (
          <div className="space-y-4">
            {loading ? (
              <div className="h-48 animate-pulse rounded-2xl bg-slate-200" />
            ) : myCourses.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
                <p className="text-slate-600">You haven&apos;t created any courses yet.</p>
                <button
                  onClick={() => setTab('create')}
                  className="mt-3 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white"
                >
                  Create Your First Course
                </button>
              </div>
            ) : (
              myCourses.map((c) => (
                <div
                  key={c.id}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm flex flex-wrap items-center justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                          c.status === 'PUBLISHED'
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-amber-100 text-amber-700'
                        }`}
                      >
                        {c.status}
                      </span>
                      <span className="text-xs text-slate-500">{c.category} • {c.level}</span>
                    </div>
                    <Link
                      href={`/courses/${c.id}`}
                      className="text-lg font-bold text-slate-900 hover:text-indigo-600"
                    >
                      {c.title}
                    </Link>
                    <div className="text-xs text-slate-500">
                      {c.enrollmentCount} students • {c.lessonCount} lessons • {c.quizCount} quizzes • Rating: {c.avgRating || 'N/A'}
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={() => openEditModal(c)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <Pencil className="h-3.5 w-3.5" /> Edit
                    </button>
                    <button
                      onClick={() => openContentModal(c)}
                      className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                    >
                      <Layers className="h-3.5 w-3.5" /> Manage Content
                    </button>
                    <button
                      onClick={() => setQuizCourseId(c.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                    >
                      <ClipboardPlus className="h-3.5 w-3.5" /> Add Quiz
                    </button>
                    <button
                      onClick={() => handleToggleStatus(c)}
                      className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      {c.status === 'PUBLISHED' ? 'Unpublish' : 'Publish'}
                    </button>
                    <button
                      onClick={() => handleDeleteCourse(c.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Delete
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'create' && (
          <form
            onSubmit={handleCreateCourse}
            className="max-w-3xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-5"
          >
            <h2 className="text-xl font-bold text-slate-900">Create New Course</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="block text-sm font-medium text-slate-700 mb-1">Course Title</label>
                <input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Full-Stack TypeScript Microservices"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-sm font-medium text-slate-700 mb-1">Short Description</label>
                <input
                  required
                  value={shortDescription}
                  onChange={(e) => setShortDescription(e.target.value)}
                  placeholder="One-line summary for course cards"
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-sm font-medium text-slate-700 mb-1">Full Description</label>
                <textarea
                  required
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                >
                  <option>Web Development</option>
                  <option>AI &amp; Machine Learning</option>
                  <option>Data Science</option>
                  <option>Cloud &amp; DevOps</option>
                  <option>Software Architecture</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Level</label>
                <select
                  value={level}
                  onChange={(e) => setLevel(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                >
                  <option value="BEGINNER">Beginner</option>
                  <option value="INTERMEDIATE">Intermediate</option>
                  <option value="ADVANCED">Advanced</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Duration (Hours)</label>
                <input
                  type="number"
                  min={1}
                  step="0.5"
                  value={durationHours}
                  onChange={(e) => setDurationHours(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">Skills Taught</label>
              <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto rounded-xl border border-slate-200 p-3">
                {skills.map((s) => {
                  const active = selectedSkillIds.includes(s.id);
                  return (
                    <button
                      type="button"
                      key={s.id}
                      onClick={() =>
                        setSelectedSkillIds((prev) =>
                          prev.includes(s.id) ? prev.filter((id) => id !== s.id) : [...prev, s.id],
                        )
                      }
                      className={`rounded-full px-3 py-1 text-xs font-medium ${
                        active ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {s.name}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="rounded-xl bg-slate-50 p-4 space-y-3 border border-slate-200">
              <div className="text-sm font-bold text-slate-800">Initial Module &amp; Lesson</div>
              <input
                required
                value={moduleTitle}
                onChange={(e) => setModuleTitle(e.target.value)}
                placeholder="Module Title"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
              <input
                required
                value={lessonTitle}
                onChange={(e) => setLessonTitle(e.target.value)}
                placeholder="First Lesson Title"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
              <textarea
                required
                rows={2}
                value={lessonContent}
                onChange={(e) => setLessonContent(e.target.value)}
                placeholder="Lesson Content"
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              {submitting ? 'Publishing...' : 'Create & Publish Course'}
            </button>
          </form>
        )}

        {tab === 'analytics' && (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-bold text-slate-900 mb-4">
              Enrollments &amp; Completion Rate by Course
            </h2>
            <div className="h-80 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics?.courseMetrics || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="title" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="enrollments" name="Enrollments" fill="#4f46e5" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="completionRate" name="Completion %" fill="#10b981" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {/* Quick Add Quiz Modal */}
        {quizCourseId && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <form
              onSubmit={handleCreateQuiz}
              className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl space-y-3"
            >
              <h3 className="text-lg font-bold text-slate-900">Add Quiz Question</h3>
              <input
                required
                value={quizTitle}
                onChange={(e) => setQuizTitle(e.target.value)}
                placeholder="Quiz Title"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                required
                value={qText}
                onChange={(e) => setQText(e.target.value)}
                placeholder="Question prompt"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <div className="grid grid-cols-2 gap-2">
                <input required value={opt0} onChange={(e) => setOpt0(e.target.value)} placeholder="Option 1" className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                <input required value={opt1} onChange={(e) => setOpt1(e.target.value)} placeholder="Option 2" className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                <input required value={opt2} onChange={(e) => setOpt2(e.target.value)} placeholder="Option 3" className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                <input required value={opt3} onChange={(e) => setOpt3(e.target.value)} placeholder="Option 4" className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600">Correct Option</label>
                <select
                  value={correctIndex}
                  onChange={(e) => setCorrectIndex(Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                >
                  <option value={0}>Option 1</option>
                  <option value={1}>Option 2</option>
                  <option value={2}>Option 3</option>
                  <option value={3}>Option 4</option>
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setQuizCourseId(null)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white"
                >
                  Save Quiz
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Edit Course Modal */}
        {editCourse && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <form
              onSubmit={handleSaveEditCourse}
              className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl space-y-3"
            >
              <h3 className="text-lg font-bold text-slate-900">Edit Course</h3>
              <div>
                <label htmlFor="edit-course-title" className="text-xs font-semibold text-slate-600">
                  Edit Course Title
                </label>
                <input
                  id="edit-course-title"
                  required
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600">Short Description</label>
                <input
                  required
                  value={editShortDesc}
                  onChange={(e) => setEditShortDesc(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600">Full Description</label>
                <textarea
                  required
                  rows={3}
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600">Level</label>
                <select
                  value={editLevel}
                  onChange={(e) => setEditLevel(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                >
                  <option value="BEGINNER">Beginner</option>
                  <option value="INTERMEDIATE">Intermediate</option>
                  <option value="ADVANCED">Advanced</option>
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditCourse(null)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Manage Modules & Lessons Modal */}
        {activeContentCourse && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 overflow-y-auto">
            <div className="w-full max-w-2xl rounded-2xl bg-white p-6 shadow-xl space-y-5 max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">Manage Course Content</h3>
                  <p className="text-xs text-slate-500">{activeContentCourse.title}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setContentCourseId(null)}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Close
                </button>
              </div>

              {/* Existing Modules & Lessons */}
              <div className="space-y-3">
                {(activeContentCourse.modules || []).map((mod: any) => (
                  <div key={mod.id} className="rounded-xl border border-slate-200 p-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-sm text-slate-900">{mod.title}</span>
                      <button
                        type="button"
                        onClick={() => handleDeleteModule(mod.id)}
                        className="text-xs font-semibold text-rose-600 hover:underline"
                      >
                        Delete Module
                      </button>
                    </div>
                    <div className="space-y-1 pl-3 border-l-2 border-slate-100">
                      {(mod.lessons || []).map((les: any) => (
                        <div key={les.id} className="flex items-center justify-between text-xs text-slate-700">
                          <span>{les.title} ({les.durationMin}m)</span>
                          <button
                            type="button"
                            onClick={() => handleDeleteLesson(les.id)}
                            className="text-rose-500 hover:underline"
                          >
                            Remove
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              {/* Add Module Form */}
              <form onSubmit={handleAddModule} className="flex gap-2 border-t border-slate-100 pt-4">
                <input
                  required
                  value={newModTitle}
                  onChange={(e) => setNewModTitle(e.target.value)}
                  placeholder="New module title"
                  className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
                <button
                  type="submit"
                  className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white"
                >
                  Add Module
                </button>
              </form>

              {/* Add Lesson Form */}
              {(activeContentCourse.modules || []).length > 0 && (
                <form onSubmit={handleAddLesson} className="space-y-2.5 rounded-xl bg-slate-50 p-4 border border-slate-200">
                  <div className="text-xs font-bold uppercase text-slate-600">Add Lesson to Module</div>
                  <select
                    value={targetModId || activeContentCourse.modules[0]?.id || ''}
                    onChange={(e) => setTargetModId(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                  >
                    {(activeContentCourse.modules || []).map((mod: any) => (
                      <option key={mod.id} value={mod.id}>
                        {mod.title}
                      </option>
                    ))}
                  </select>
                  <input
                    required
                    value={newLessonTitle}
                    onChange={(e) => setNewLessonTitle(e.target.value)}
                    placeholder="Lesson title"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                  />
                  <textarea
                    required
                    rows={2}
                    value={newLessonContent}
                    onChange={(e) => setNewLessonContent(e.target.value)}
                    placeholder="Lesson content"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                  />
                  <input
                    value={newLessonVideoUrl}
                    onChange={(e) => setNewLessonVideoUrl(e.target.value)}
                    placeholder="Optional https:// video embed URL"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                  />
                  <button
                    type="submit"
                    className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white"
                  >
                    Add Lesson
                  </button>
                </form>
              )}
            </div>
          </div>
        )}
      </div>
    </ProtectedRoute>
  );
}
