import type { Metadata } from 'next';
import './globals.css';
import { AuthProvider } from '@/context/AuthContext';
import { ToastProvider } from '@/components/Toast';
import { Navbar } from '@/components/Navbar';

export const metadata: Metadata = {
  title: 'SkillPath AI — Online Learning & Course Recommendation Platform',
  description:
    'Personalized online learning platform with AI-powered hybrid course recommendations, career skill-gap analysis, quizzes, analytics, and verifiable certificates.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col bg-slate-50 text-slate-900 antialiased">
        <AuthProvider>
          <ToastProvider>
            <Navbar />
            <main className="flex-1">{children}</main>
            <footer className="border-t border-slate-200 bg-white py-6 text-center text-xs text-slate-500">
              <div className="mx-auto max-w-7xl px-4">
                SkillPath AI — Online Learning &amp; Course Recommendation Platform • Built with Next.js, NestJS, PostgreSQL, Prisma &amp; Python FastAPI ML
              </div>
            </footer>
          </ToastProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
