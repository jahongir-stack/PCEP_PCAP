"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, Flag, Loader2, Send, ArrowLeft } from "lucide-react";
import { formatSeconds } from "@/lib/utils";
import { getLocalSession, isLocalSessionId, submitLocalSession } from "@/lib/local-exam-store";

export default function ExamSubmitConfirmationPage() {
  const params = useParams<{ sessionId: string }>();
  const router = useRouter();
  const sessionId = params.sessionId;

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [examType, setExamType] = useState("PCEP");
  const [questions, setQuestions] = useState<Array<{ id: string; index: number }>>([]);
  const [userAnswers, setUserAnswers] = useState<Record<string, string[]>>({});
  const [flaggedIds, setFlaggedIds] = useState<string[]>([]);
  const [remainingSeconds, setRemainingSeconds] = useState(0);

  useEffect(() => {
    if (isLocalSessionId(sessionId)) {
      const local = getLocalSession(sessionId);
      if (!local) {
        router.push("/dashboard");
        return;
      }
      if (local.status !== "IN_PROGRESS") {
        router.push(`/results/${sessionId}`);
        return;
      }
      const rem = Math.max(0, Math.floor((new Date(local.expiresAt).getTime() - Date.now()) / 1000));
      setExamType(local.examType);
      setQuestions(local.questions);
      setUserAnswers(local.userAnswers || {});
      setFlaggedIds(local.flaggedQuestionIds || []);
      setRemainingSeconds(rem);
      setLoading(false);
      return;
    }
    fetch(`/api/exams/session/${sessionId}`, { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) {
          router.push("/dashboard");
          return;
        }
        const data = await res.json();
        if (data.completed) {
          router.push(`/results/${sessionId}`);
          return;
        }
        setExamType(data.session.examType);
        setQuestions(data.questions || []);
        setUserAnswers(data.session.userAnswers || {});
        setFlaggedIds(data.session.flaggedQuestionIds || []);
        setRemainingSeconds(data.session.remainingSeconds || 0);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [router, sessionId]);

  async function confirmSubmit() {
    setSubmitting(true);
    if (isLocalSessionId(sessionId)) {
      submitLocalSession(sessionId, userAnswers, flaggedIds);
      if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      }
      router.push(`/results/${sessionId}`);
      return;
    }
    const res = await fetch(`/api/exams/session/${sessionId}/submit`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userAnswers, flaggedQuestionIds: flaggedIds }),
    });
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
    if (res.ok) {
      router.push(`/results/${sessionId}`);
    } else {
      setSubmitting(false);
    }
  }

  const answeredCount = questions.filter((q) => (userAnswers[q.id]?.length ?? 0) > 0).length;
  const unansweredCount = questions.length - answeredCount;

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#0B0F19] px-4 py-12">
      <div className="w-full max-w-2xl rounded-2xl border border-white/10 bg-[#111827] p-8 shadow-2xl">
        {loading ? (
          <div className="py-12 flex justify-center text-gray-400">
            <Loader2 className="h-6 w-6 animate-spin mr-2" />
            Loading submission summary...
          </div>
        ) : (
          <>
            <h1 className="text-2xl font-bold text-white">
              Submit {examType} Mock Exam?
            </h1>
            <p className="mt-1 text-sm text-gray-400">
              Review your completion status before finalizing. Once submitted, you cannot change your answers.
            </p>

            <div className="mt-6 grid grid-cols-3 gap-4">
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-center">
                <CheckCircle2 className="mx-auto h-5 w-5 text-emerald-400" />
                <p className="mt-1.5 text-2xl font-bold text-white">{answeredCount}</p>
                <p className="text-xs text-emerald-300">Answered</p>
              </div>
              <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-center">
                <AlertCircle className="mx-auto h-5 w-5 text-amber-400" />
                <p className="mt-1.5 text-2xl font-bold text-white">{unansweredCount}</p>
                <p className="text-xs text-amber-300">Unanswered</p>
              </div>
              <div className="rounded-xl border border-[#FFD43B]/30 bg-[#FFD43B]/10 p-4 text-center">
                <Flag className="mx-auto h-5 w-5 text-[#FFD43B]" />
                <p className="mt-1.5 text-2xl font-bold text-white">{flaggedIds.length}</p>
                <p className="text-xs text-[#FFD43B]">Flagged</p>
              </div>
            </div>

            <div className="mt-6 rounded-xl border border-white/[0.08] bg-[#0B0F19] p-4">
              <div className="flex items-center justify-between text-xs text-gray-400 mb-3">
                <span>Question Status Overview</span>
                <span className="font-mono">Time Remaining: {formatSeconds(remainingSeconds)}</span>
              </div>
              <div className="grid grid-cols-8 sm:grid-cols-10 gap-2">
                {questions.map((q) => {
                  const isAns = (userAnswers[q.id]?.length ?? 0) > 0;
                  const isFlag = flaggedIds.includes(q.id);
                  return (
                    <div
                      key={q.id}
                      className={`relative flex h-8 items-center justify-center rounded border text-xs font-bold ${
                        isAns
                          ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                          : "border-white/10 bg-[#111827] text-gray-500"
                      }`}
                    >
                      {q.index}
                      {isFlag && (
                        <span className="absolute -right-1 -top-1 h-2 w-2 rounded-full bg-[#FFD43B]" />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
              <Link
                href={`/exam/session/${sessionId}`}
                className="inline-flex items-center gap-2 rounded-xl border border-white/15 px-5 py-3 text-sm font-semibold text-gray-200 hover:bg-white/5"
              >
                <ArrowLeft className="h-4 w-4" />
                Return to Exam
              </Link>
              <button
                onClick={confirmSubmit}
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-emerald-500 px-6 py-3 text-sm font-bold text-white shadow-lg shadow-emerald-600/25 hover:brightness-110 disabled:opacity-60"
              >
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                Confirm &amp; Submit Exam
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
