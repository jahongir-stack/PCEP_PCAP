"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  CheckCircle2,
  XCircle,
  MinusCircle,
  Clock,
  ShieldAlert,
  FileSearch,
  RotateCcw,
  History,
  Loader2,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { useLanguage } from "@/lib/i18n";
import { localizeTopic } from "@/lib/localize-question";
import { CircularProgress } from "@/components/CircularProgress";
import { TopicPerformanceChart, type TopicStat } from "@/components/TopicPerformanceChart";
import { formatDateTime, formatSeconds } from "@/lib/utils";
import { getLocalResultsPayload, isLocalSessionId } from "@/lib/local-exam-store";

interface ResultsPayload {
  result: {
    sessionId: string;
    examType: "PCEP" | "PCAP";
    status: string;
    terminationReason: string | null;
    startedAt: string;
    submittedAt: string;
    timeSpent: number;
    totalQuestions: number;
    correctCount: number;
    incorrectCount: number;
    unansweredCount: number;
    score: number;
    percentage: number;
    passingScore: number;
    passed: boolean;
    violationCount: number;
    allowReview: boolean;
  };
  topicBreakdown: TopicStat[];
  monitoringEvents: Array<{
    id: string;
    eventType: string;
    timestamp: string;
    details: string | null;
  }>;
}

export default function ExamResultsPage() {
  const params = useParams<{ sessionId: string }>();
  const router = useRouter();
  const { lang, t } = useLanguage();
  const sessionId = params.sessionId;

  const [data, setData] = useState<ResultsPayload | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isLocalSessionId(sessionId)) {
      const payload = getLocalResultsPayload(sessionId);
      if (!payload) {
        router.push("/dashboard");
        return;
      }
      setData(payload);
      setLoading(false);
      return;
    }
    fetch(`/api/exams/session/${sessionId}/results`, { cache: "no-store" })
      .then(async (res) => {
        if (res.status === 401) {
          router.push("/");
          return;
        }
        if (!res.ok) {
          router.push("/dashboard");
          return;
        }
        setData(await res.json());
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [router, sessionId]);

  if (loading || !data) {
    return (
      <div className="min-h-screen bg-[#0B0F19]">
        <Navbar />
        <div className="flex h-64 items-center justify-center text-gray-400">
          <Loader2 className="h-6 w-6 animate-spin mr-2" />
          {t.calculatingResults}
        </div>
      </div>
    );
  }

  const { result, topicBreakdown, monitoringEvents } = data;

  return (
    <div className="min-h-screen bg-[#0B0F19]">
      <Navbar />
      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl border border-white/10 bg-[#111827] p-8 shadow-2xl"
        >
          <div className="flex flex-col items-center justify-between gap-8 md:flex-row">
            <div className="space-y-3 text-center md:text-left">
              <span className="inline-block rounded-lg bg-[#3776AB]/20 px-3 py-1 text-xs font-bold tracking-wider text-[#60A5FA]">
                {result.examType} MOCK EXAM RESULT
              </span>
              <h1 className="text-3xl font-extrabold text-white">
                Status:{" "}
                <span className={result.passed ? "text-emerald-400" : "text-red-400"}>
                  {result.passed ? "PASS" : "FAIL"}
                </span>
              </h1>
              <p className="text-sm text-gray-400">
                Passing threshold: <strong className="text-white">{result.passingScore}%</strong>{" "}
                &bull; Time spent:{" "}
                <strong className="text-white font-mono">
                  {formatSeconds(result.timeSpent)}
                </strong>
              </p>

              {result.terminationReason && (
                <div className="inline-flex items-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-2 text-xs font-medium text-red-300">
                  <ShieldAlert className="h-4 w-4 shrink-0" />
                  Termination Reason: {result.terminationReason}
                </div>
              )}
            </div>

            <CircularProgress
              percentage={result.percentage}
              passed={result.passed}
              label={result.passed ? t.passedBadge : t.failedBadge}
            />
          </div>

          <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div className="rounded-xl border border-white/[0.08] bg-[#0B0F19] p-4">
              <p className="text-xs text-gray-400">Total Questions</p>
              <p className="mt-1 text-2xl font-bold text-white">{result.totalQuestions}</p>
            </div>
            <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4">
              <div className="flex items-center gap-1.5 text-xs text-emerald-400">
                <CheckCircle2 className="h-4 w-4" />
                Correct
              </div>
              <p className="mt-1 text-2xl font-bold text-emerald-400">{result.correctCount}</p>
            </div>
            <div className="rounded-xl border border-red-500/20 bg-red-500/5 p-4">
              <div className="flex items-center gap-1.5 text-xs text-red-400">
                <XCircle className="h-4 w-4" />
                Incorrect
              </div>
              <p className="mt-1 text-2xl font-bold text-red-400">{result.incorrectCount}</p>
            </div>
            <div className="rounded-xl border border-white/[0.08] bg-[#0B0F19] p-4">
              <div className="flex items-center gap-1.5 text-xs text-gray-400">
                <MinusCircle className="h-4 w-4" />
                Unanswered
              </div>
              <p className="mt-1 text-2xl font-bold text-gray-300">{result.unansweredCount}</p>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-3 border-t border-white/[0.08] pt-6">
            {result.allowReview && (
              <Link
                href={`/results/${sessionId}/analysis`}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#3776AB] to-[#2B5D88] px-6 py-3 text-sm font-bold text-white shadow-lg shadow-[#3776AB]/25 hover:brightness-110"
              >
                <FileSearch className="h-4 w-4" />
                Detailed Question Analysis
              </Link>
            )}
            <Link
              href={`/exam/${result.examType.toLowerCase()}`}
              className="inline-flex items-center gap-2 rounded-xl border border-white/15 px-5 py-3 text-sm font-semibold text-gray-200 hover:bg-white/5"
            >
              <RotateCcw className="h-4 w-4" />
              Retake {result.examType}
            </Link>
            <Link
              href="/history"
              className="inline-flex items-center gap-2 rounded-xl border border-white/15 px-5 py-3 text-sm font-semibold text-gray-200 hover:bg-white/5"
            >
              <History className="h-4 w-4" />
              Exam History
            </Link>
          </div>
        </motion.div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-white/[0.08] bg-[#111827] p-6">
            <h2 className="text-lg font-bold text-white mb-4">{t.topicPerformanceTitle}</h2>
            <TopicPerformanceChart data={topicBreakdown} />
          </div>

          <div className="rounded-2xl border border-white/[0.08] bg-[#111827] p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-white">Proctoring &amp; Monitoring Log</h2>
              <span className="text-xs font-mono text-gray-400">
                {result.violationCount} violation(s)
              </span>
            </div>
            {monitoringEvents.length === 0 ? (
              <p className="py-8 text-center text-sm text-emerald-400">
                Clean session — zero monitoring violations recorded.
              </p>
            ) : (
              <div className="space-y-2.5 max-h-64 overflow-y-auto">
                {monitoringEvents.map((ev) => (
                  <div
                    key={ev.id}
                    className="flex items-start justify-between gap-3 rounded-xl border border-white/[0.06] bg-[#0B0F19] px-4 py-3 text-xs"
                  >
                    <div>
                      <span className="font-bold text-amber-300">{ev.eventType}</span>
                      {ev.details && <p className="text-gray-400 mt-0.5">{ev.details}</p>}
                    </div>
                    <span className="shrink-0 font-mono text-gray-500">
                      <Clock className="inline h-3 w-3 mr-1" />
                      {formatDateTime(ev.timestamp)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
