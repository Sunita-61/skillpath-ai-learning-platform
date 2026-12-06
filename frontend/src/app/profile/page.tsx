'use client';

import React, { useEffect, useState } from 'react';
import { Save, Sparkles } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { usersApi } from '@/lib/api';
import { Skill } from '@/types';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { useToast } from '@/components/Toast';

export default function ProfilePage() {
  const { user, refreshUser } = useAuth();
  const { showToast } = useToast();

  const [name, setName] = useState('');
  const [bio, setBio] = useState('');
  const [allSkills, setAllSkills] = useState<Skill[]>([]);
  const [skillLevels, setSkillLevels] = useState<Record<string, number>>({});
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingSkills, setSavingSkills] = useState(false);

  useEffect(() => {
    if (user) {
      setName(user.name || '');
      setBio(user.bio || '');
      const map: Record<string, number> = {};
      (user.userSkills || []).forEach((us) => {
        map[us.skillId] = us.proficiency;
      });
      setSkillLevels(map);
    }
  }, [user]);

  useEffect(() => {
    usersApi
      .listSkills()
      .then((res) => setAllSkills(res.data || []))
      .catch(() => {});
  }, []);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await usersApi.updateProfile({ name, bio });
      await refreshUser();
      showToast('Profile updated!', 'success');
    } catch {
      showToast('Failed to update profile', 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSaveSkills = async () => {
    setSavingSkills(true);
    try {
      const payload = Object.entries(skillLevels)
        .filter(([, level]) => level > 0)
        .map(([skillId, proficiency]) => ({ skillId, proficiency }));
      await usersApi.updateMySkills(payload);
      await refreshUser();
      showToast('Skills saved! Your Career Skill-Gap & AI Recommendations are updated.', 'success');
    } catch {
      showToast('Failed to save skills', 'error');
    } finally {
      setSavingSkills(false);
    }
  };

  return (
    <ProtectedRoute>
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Profile &amp; Skills</h1>
          <p className="mt-1 text-sm text-slate-600">
            Keep your skill proficiencies updated to sharpen your AI recommendations and Career Skill-Gap analysis.
          </p>
        </div>

        <form
          onSubmit={handleSaveProfile}
          className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4"
        >
          <h2 className="text-lg font-bold text-slate-900">Personal Details</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Full Name</label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
              <input
                disabled
                value={user?.email || ''}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-500"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Bio</label>
            <textarea
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={savingProfile}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            <Save className="h-4 w-4" />
            {savingProfile ? 'Saving...' : 'Save Profile'}
          </button>
        </form>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-indigo-600" /> My Skill Proficiencies (0–5)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Set 0 if you don&apos;t have the skill yet, or 1 (Beginner) to 5 (Expert).
              </p>
            </div>
            <button
              onClick={handleSaveSkills}
              disabled={savingSkills}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              <Save className="h-4 w-4" />
              {savingSkills ? 'Saving...' : 'Save Skills'}
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {allSkills.map((skill) => {
              const current = skillLevels[skill.id] || 0;
              return (
                <div
                  key={skill.id}
                  className="flex items-center justify-between rounded-xl border border-slate-200 px-4 py-3"
                >
                  <div>
                    <div className="font-semibold text-sm text-slate-900">{skill.name}</div>
                    <div className="text-[11px] text-slate-500">{skill.category}</div>
                  </div>
                  <div className="flex items-center gap-1">
                    {[0, 1, 2, 3, 4, 5].map((lvl) => (
                      <button
                        key={lvl}
                        type="button"
                        onClick={() =>
                          setSkillLevels((prev) => ({ ...prev, [skill.id]: lvl }))
                        }
                        className={`h-7 w-7 rounded-lg text-xs font-bold transition-colors ${
                          current === lvl
                            ? lvl === 0
                              ? 'bg-slate-700 text-white'
                              : 'bg-indigo-600 text-white'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        {lvl}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </ProtectedRoute>
  );
}
