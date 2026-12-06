'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Award, Download, ExternalLink, Copy, Check } from 'lucide-react';
import { Certificate } from '@/types';
import { certificatesApi } from '@/lib/api';
import { useToast } from './Toast';

export function CertificateCard({ certificate }: { certificate: Certificate }) {
  const { showToast } = useToast();
  const [downloading, setDownloading] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleDownloadPdf = async () => {
    setDownloading(true);
    try {
      const res = await certificatesApi.downloadPdf(certificate.id);
      const blob = new Blob([res.data], { type: 'application/pdf' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `SkillPath-Certificate-${certificate.certificateCode}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      showToast('PDF Certificate downloaded!', 'success');
    } catch {
      showToast('Failed to download PDF certificate', 'error');
    } finally {
      setDownloading(false);
    }
  };

  const handleCopyCode = () => {
    navigator.clipboard.writeText(certificate.certificateCode);
    setCopied(true);
    showToast('Verification code copied!', 'info');
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-indigo-200 bg-white shadow-sm">
      <div className="bg-gradient-to-r from-indigo-600 to-violet-600 p-5 text-white flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/20 backdrop-blur-sm">
            <Award className="h-6 w-6" />
          </div>
          <div>
            <div className="text-xs uppercase tracking-wider text-indigo-100 font-semibold">
              Verified Completion Certificate
            </div>
            <h3 className="text-lg font-bold">{certificate.course?.title || 'Course Certificate'}</h3>
          </div>
        </div>
      </div>

      <div className="p-5 space-y-4">
        <div className="grid grid-cols-2 gap-3 text-sm">
          <div>
            <div className="text-xs text-slate-500">Issued To</div>
            <div className="font-semibold text-slate-900">{certificate.user?.name || 'Student'}</div>
          </div>
          <div>
            <div className="text-xs text-slate-500">Instructor</div>
            <div className="font-semibold text-slate-900">
              {certificate.course?.instructor?.name || 'SkillPath Instructor'}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500">Date Issued</div>
            <div className="font-semibold text-slate-900">
              {new Date(certificate.issuedAt).toLocaleDateString()}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500">Verification Code</div>
            <button
              onClick={handleCopyCode}
              className="inline-flex items-center gap-1 font-mono text-xs font-bold text-indigo-700 hover:underline"
            >
              {certificate.certificateCode}
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-100">
          <button
            onClick={handleDownloadPdf}
            disabled={downloading}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" />
            {downloading ? 'Generating PDF...' : 'Download PDF'}
          </button>
          <Link
            href={`/certificates/verify/${certificate.certificateCode}`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Public Verification
          </Link>
        </div>
      </div>
    </div>
  );
}
