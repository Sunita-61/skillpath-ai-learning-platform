'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Award, Search } from 'lucide-react';
import { certificatesApi } from '@/lib/api';
import { Certificate } from '@/types';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { CertificateCard } from '@/components/CertificateCard';
import { useAuth } from '@/context/AuthContext';

export default function CertificatesPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [certificates, setCertificates] = useState<Certificate[]>([]);
  const [verifyCode, setVerifyCode] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    certificatesApi
      .my()
      .then((res) => setCertificates(res.data || []))
      .catch(() => setCertificates([]))
      .finally(() => setLoading(false));
  }, [user]);

  const handleVerify = (e: React.FormEvent) => {
    e.preventDefault();
    if (verifyCode.trim()) {
      router.push(`/certificates/verify/${encodeURIComponent(verifyCode.trim().toUpperCase())}`);
    }
  };

  return (
    <ProtectedRoute>
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold text-slate-900">My Certificates</h1>
            <p className="mt-1 text-sm text-slate-600">
              Download official PDF certificates and share verification links with employers.
            </p>
          </div>

          <form onSubmit={handleVerify} className="flex gap-2">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={verifyCode}
                onChange={(e) => setVerifyCode(e.target.value)}
                placeholder="Verify code (e.g. SP-2026-ALEX01)"
                className="rounded-xl border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
            >
              Verify
            </button>
          </form>
        </div>

        {loading ? (
          <div className="h-48 animate-pulse rounded-2xl bg-slate-200" />
        ) : certificates.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
            <Award className="mx-auto h-10 w-10 text-slate-300" />
            <h3 className="mt-3 font-bold text-slate-800">No certificates earned yet</h3>
            <p className="mt-1 text-sm text-slate-500">
              Complete 100% of lessons and pass the quiz in any enrolled course to earn your
              certificate.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {certificates.map((cert) => (
              <CertificateCard key={cert.id} certificate={cert} />
            ))}
          </div>
        )}
      </div>
    </ProtectedRoute>
  );
}
