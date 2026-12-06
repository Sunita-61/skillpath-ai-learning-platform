'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { CheckCircle2, XCircle, Award } from 'lucide-react';
import { certificatesApi } from '@/lib/api';

export default function VerifyCertificatePage() {
  const params = useParams();
  const code = String(params.code);
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    certificatesApi
      .verify(code)
      .then((res) => setData(res.data))
      .catch(() => setData({ valid: false }))
      .finally(() => setLoading(false));
  }, [code]);

  if (loading) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-600" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-4 py-16">
      {data?.valid && data?.certificate ? (
        <div className="rounded-3xl border-2 border-emerald-200 bg-white p-8 shadow-md text-center space-y-5">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
            <CheckCircle2 className="h-9 w-9" />
          </div>
          <div>
            <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold uppercase tracking-wider text-emerald-700">
              Authentic Certificate Verified
            </span>
            <h1 className="mt-3 text-3xl font-extrabold text-slate-900">
              {data.certificate.studentName}
            </h1>
            <p className="mt-1 text-sm text-slate-600">has successfully completed</p>
            <h2 className="mt-2 text-2xl font-bold text-indigo-600">
              {data.certificate.courseTitle}
            </h2>
          </div>

          <div className="grid grid-cols-2 gap-4 rounded-2xl bg-slate-50 p-5 text-left text-sm">
            <div>
              <div className="text-xs text-slate-500">Certificate Code</div>
              <div className="font-mono font-bold text-slate-900">
                {data.certificate.certificateCode}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Issued On</div>
              <div className="font-semibold text-slate-900">
                {new Date(data.certificate.issuedAt).toLocaleDateString()}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Instructor</div>
              <div className="font-semibold text-slate-900">{data.certificate.instructorName}</div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Category &amp; Hours</div>
              <div className="font-semibold text-slate-900">
                {data.certificate.courseCategory} • {data.certificate.durationHours}h
              </div>
            </div>
          </div>

          <Link
            href="/courses"
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            <Award className="h-4 w-4" /> Explore SkillPath AI Courses
          </Link>
        </div>
      ) : (
        <div className="rounded-3xl border border-rose-200 bg-white p-10 text-center space-y-4">
          <XCircle className="mx-auto h-12 w-12 text-rose-500" />
          <h1 className="text-2xl font-bold text-slate-900">Certificate Not Found</h1>
          <p className="text-sm text-slate-600">
            No valid certificate matches verification code <code className="font-mono font-bold">{code}</code>.
          </p>
          <Link href="/" className="inline-block text-sm font-semibold text-indigo-600 hover:underline">
            Return Home
          </Link>
        </div>
      )}
    </div>
  );
}
