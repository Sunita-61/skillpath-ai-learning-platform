'use client';

import React, { useState } from 'react';
import { CheckCircle2, XCircle, RotateCcw, Award } from 'lucide-react';
import { Quiz } from '@/types';
import { quizzesApi } from '@/lib/api';
import { useToast } from './Toast';

interface QuizPlayerProps {
  quiz: Quiz;
  onSubmitted?: (result: any) => void;
}

export function QuizPlayer({ quiz, onSubmitted }: QuizPlayerProps) {
  const { showToast } = useToast();
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<any>(null);

  const handleSelect = (questionId: string, optionIndex: number) => {
    if (result) return;
    setAnswers((prev) => ({ ...prev, [questionId]: optionIndex }));
  };

  const handleSubmit = async () => {
    if (Object.keys(answers).length < quiz.questions.length) {
      showToast('Please answer all questions before submitting.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      const res = await quizzesApi.submit(quiz.id, answers);
      setResult(res.data);
      showToast(
        res.data.passed
          ? `Quiz passed with ${res.data.score}%!`
          : `You scored ${res.data.score}%. Passing score is ${quiz.passingScore}%.`,
        res.data.passed ? 'success' : 'error',
      );
      onSubmitted?.(res.data);
    } catch (err: any) {
      showToast(err.response?.data?.message || 'Failed to submit quiz', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = () => {
    setAnswers({});
    setResult(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
        <div>
          <h3 className="text-lg font-bold text-slate-900">{quiz.title}</h3>
          {quiz.description && <p className="text-sm text-slate-600 mt-0.5">{quiz.description}</p>}
        </div>
        <span className="rounded-full bg-indigo-100 px-3 py-1 text-xs font-semibold text-indigo-800">
          Passing Score: {quiz.passingScore}%
        </span>
      </div>

      {result && (
        <div
          className={`rounded-2xl border p-5 flex flex-wrap items-center justify-between gap-4 ${
            result.passed
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
              : 'border-rose-200 bg-rose-50 text-rose-900'
          }`}
        >
          <div className="flex items-center gap-3">
            {result.passed ? (
              <Award className="h-8 w-8 text-emerald-600" />
            ) : (
              <XCircle className="h-8 w-8 text-rose-600" />
            )}
            <div>
              <div className="text-lg font-bold">
                {result.passed ? 'Congratulations! You Passed' : 'Keep Practicing — Try Again'}
              </div>
              <div className="text-sm opacity-90">
                Score: <strong>{result.score}%</strong> ({result.correctCount} / {result.totalQuestions} correct)
              </div>
            </div>
          </div>
          <button
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 rounded-lg bg-white px-4 py-2 text-sm font-semibold text-slate-800 shadow-sm hover:bg-slate-100"
          >
            <RotateCcw className="h-4 w-4" />
            Retake Quiz
          </button>
        </div>
      )}

      <div className="space-y-4">
        {quiz.questions.map((q, idx) => {
          const fb = result?.feedback?.find((f: any) => f.questionId === q.id);
          return (
            <div key={q.id} className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="font-semibold text-slate-900">
                {idx + 1}. {q.question}
              </div>
              <div className="mt-3 space-y-2">
                {q.options.map((opt, optIdx) => {
                  const selected = answers[q.id] === optIdx;
                  let style = 'border-slate-200 hover:border-indigo-300 hover:bg-indigo-50/40';
                  if (fb) {
                    if (optIdx === fb.correctIndex) {
                      style = 'border-emerald-500 bg-emerald-50 text-emerald-900';
                    } else if (selected && !fb.isCorrect) {
                      style = 'border-rose-400 bg-rose-50 text-rose-900';
                    } else {
                      style = 'border-slate-200 opacity-70';
                    }
                  } else if (selected) {
                    style = 'border-indigo-600 bg-indigo-50 text-indigo-900 ring-1 ring-indigo-600';
                  }

                  return (
                    <button
                      type="button"
                      key={optIdx}
                      onClick={() => handleSelect(q.id, optIdx)}
                      disabled={Boolean(result)}
                      className={`flex w-full items-center justify-between rounded-lg border px-4 py-3 text-left text-sm transition-all ${style}`}
                    >
                      <span>{opt}</span>
                      {fb && optIdx === fb.correctIndex && (
                        <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                      )}
                      {fb && selected && !fb.isCorrect && (
                        <XCircle className="h-4 w-4 text-rose-600 shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>
              {fb?.explanation && (
                <div className="mt-3 rounded-lg bg-slate-50 px-3.5 py-2.5 text-xs text-slate-700 border border-slate-200">
                  <strong>Explanation:</strong> {fb.explanation}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {!result && (
        <div className="flex justify-end">
          <button
            onClick={handleSubmit}
            disabled={submitting}
            className="rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:opacity-50"
          >
            {submitting ? 'Grading Quiz...' : 'Submit Quiz Answers'}
          </button>
        </div>
      )}
    </div>
  );
}
