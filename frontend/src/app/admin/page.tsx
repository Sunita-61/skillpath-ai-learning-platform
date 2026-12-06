'use client';

import React, { useEffect, useState, useCallback } from 'react';
import {
  Users,
  BookOpen,
  Award,
  Activity,
  Cpu,
  Plus,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import { analyticsApi, coursesApi, usersApi } from '@/lib/api';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/components/Toast';

const PIE_COLORS = ['#4f46e5', '#10b981', '#f59e0b'];

export default function AdminPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [analytics, setAnalytics] = useState<any>(null);
  const [users, setUsers] = useState<any[]>([]);
  const [courses, setCourses] = useState<any[]>([]);
  const [newSkillName, setNewSkillName] = useState('');
  const [newSkillCategory, setNewSkillCategory] = useState('Programming');

  const loadData = useCallback(async () => {
    try {
      const [aRes, uRes, cRes] = await Promise.all([
        analyticsApi.admin(),
        usersApi.listUsers(),
        coursesApi.list({ includeAll: 'true', limit: 50 }),
      ]);
      setAnalytics(aRes.data);
      setUsers(uRes.data || []);
      setCourses(cRes.data?.data || []);
    } catch {
      showToast('Failed to load admin console data', 'error');
    }
  }, [showToast]);

  useEffect(() => {
    if (user?.role === 'ADMIN') {
      loadData();
    }
  }, [user, loadData]);

  const handleRoleChange = async (userId: string, role: string) => {
    try {
      await usersApi.updateUserRole(userId, role);
      showToast('User role updated', 'success');
      loadData();
    } catch {
      showToast('Failed to update role', 'error');
    }
  };

  const handleCourseStatus = async (courseId: string, status: string) => {
    try {
      await coursesApi.update(courseId, { status });
      showToast(`Course status updated to ${status}`, 'success');
      loadData();
    } catch {
      showToast('Failed to update course status', 'error');
    }
  };

  const handleAddSkill = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await usersApi.createSkill({ name: newSkillName, category: newSkillCategory });
      showToast(`Skill "${newSkillName}" added!`, 'success');
      setNewSkillName('');
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Failed to add skill', 'error');
    }
  };

  return (
    <ProtectedRoute roles={['ADMIN']}>
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-slate-900">Admin Analytics &amp; Console</h1>
            <p className="mt-1 text-sm text-slate-600">
              Platform-wide KPIs, AI recommendation engine health, user roles, and course moderation.
            </p>
          </div>
          {analytics?.aiService && (
            <div
              className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold ${
                analytics.aiService.status === 'online'
                  ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                  : 'bg-amber-50 text-amber-700 ring-1 ring-amber-200'
              }`}
            >
              <Cpu className="h-4 w-4" />
              AI Microservice: {analytics.aiService.status.toUpperCase()}
            </div>
          )}
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[
            { label: 'Total Users', value: analytics?.kpis?.totalUsers ?? 0, icon: Users },
            { label: 'Published Courses', value: analytics?.kpis?.publishedCourses ?? 0, icon: BookOpen },
            { label: 'Total Enrollments', value: analytics?.kpis?.totalEnrollments ?? 0, icon: Activity },
            { label: 'Certificates Issued', value: analytics?.kpis?.totalCertificates ?? 0, icon: Award },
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

        {/* Charts */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-base font-bold text-slate-900 mb-4">Enrollments by Category</h2>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics?.enrollmentsByCategory || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="category" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="enrollments" fill="#4f46e5" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-base font-bold text-slate-900 mb-4">Users by Role</h2>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={analytics?.usersByRole || []}
                    dataKey="count"
                    nameKey="role"
                    cx="50%"
                    cy="50%"
                    outerRadius={80}
                    label
                  >
                    {(analytics?.usersByRole || []).map((_: any, idx: number) => (
                      <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Add Skill */}
        <form
          onSubmit={handleAddSkill}
          className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm flex flex-wrap items-end gap-3"
        >
          <div className="flex-1 min-w-[200px]">
            <label className="block text-xs font-semibold text-slate-600 mb-1">Add New Platform Skill</label>
            <input
              required
              value={newSkillName}
              onChange={(e) => setNewSkillName(e.target.value)}
              placeholder="e.g., Terraform, PyTorch, Redis"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="w-48">
            <label className="block text-xs font-semibold text-slate-600 mb-1">Category</label>
            <input
              required
              value={newSkillCategory}
              onChange={(e) => setNewSkillCategory(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" /> Add Skill
          </button>
        </form>

        {/* User Management */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm overflow-x-auto">
          <h2 className="text-lg font-bold text-slate-900 mb-4">User Management ({users.length})</h2>
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
              <tr>
                <th className="py-2 pr-4">Name</th>
                <th className="py-2 pr-4">Email</th>
                <th className="py-2 pr-4">Enrollments</th>
                <th className="py-2 pr-4">Certificates</th>
                <th className="py-2">Role</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="py-3 pr-4 font-semibold text-slate-900">{u.name}</td>
                  <td className="py-3 pr-4 text-slate-600">{u.email}</td>
                  <td className="py-3 pr-4">{u._count?.enrollments ?? 0}</td>
                  <td className="py-3 pr-4">{u._count?.certificates ?? 0}</td>
                  <td className="py-3">
                    <select
                      value={u.role}
                      onChange={(e) => handleRoleChange(u.id, e.target.value)}
                      className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold"
                    >
                      <option value="STUDENT">STUDENT</option>
                      <option value="INSTRUCTOR">INSTRUCTOR</option>
                      <option value="ADMIN">ADMIN</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        {/* Course Moderation */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm overflow-x-auto">
          <h2 className="text-lg font-bold text-slate-900 mb-4">Course Moderation ({courses.length})</h2>
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
              <tr>
                <th className="py-2 pr-4">Course</th>
                <th className="py-2 pr-4">Instructor</th>
                <th className="py-2 pr-4">Category</th>
                <th className="py-2 pr-4">Students</th>
                <th className="py-2">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {courses.map((c) => (
                <tr key={c.id}>
                  <td className="py-3 pr-4 font-semibold text-slate-900">{c.title}</td>
                  <td className="py-3 pr-4 text-slate-600">{c.instructor?.name}</td>
                  <td className="py-3 pr-4 text-slate-600">{c.category}</td>
                  <td className="py-3 pr-4">{c.enrollmentCount}</td>
                  <td className="py-3">
                    <select
                      value={c.status}
                      onChange={(e) => handleCourseStatus(c.id, e.target.value)}
                      className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold"
                    >
                      <option value="PUBLISHED">PUBLISHED</option>
                      <option value="DRAFT">DRAFT</option>
                      <option value="ARCHIVED">ARCHIVED</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>
    </ProtectedRoute>
  );
}
