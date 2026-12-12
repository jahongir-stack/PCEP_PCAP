"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  XCircle,
  MinusCircle,
  BookOpen,
  Loader2,
  Sparkles,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { useLanguage } from "@/lib/i18n";
import {
  localizeTopic,
  localizeDifficulty,
  localizeQuestionText,
  localizeOptionText,
  localizeExplanation,
} from "@/lib/localize-question";
import { PythonCodeBlock } from "@/components/PythonCodeBlock";
import { getLocalResultsPayload, isLocalSessionId } from "@/lib/local-exam-store";

interface DetailedQuestion {
  number: number;
  questionId: string;
  topic: string;
  difficulty: string;
  questionType: string;
  questionText: string;
  codeSnippet: string | null;
  options: Array<{ id: string; text: string; matchTarget?: string }>;
  selectedAnswers: string[];
  correctAnswers: string[];
  result: "CORRECT" | "INCORRECT" | "UNANSWERED";
  explanation: string | null;
}

export default function DetailedQuestionAnalysisPage() {
  const params = useParams<{ sessionId: string }>();
  const router = useRouter();
  const { lang, t } = useLanguage();
  const sessionId = params.sessionId;

  const [examType, setExamType] = useState("PCEP");
  const [questions, setQuestions] = useState<DetailedQuestion[]>([]);
  const [filter, setFilter] = useState<"ALL" | "INCORRECT" | "CORRECT" | "UNANSWERED">("ALL");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isLocalSessionId(sessionId)) {
      const payload = getLocalResultsPayload(sessionId);
      if (!payload) {
        router.push("/dashboard");
        return;
      }
      setExamType(payload.result.examType);
      setQuestions(payload.questions || []);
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
        const data = await res.json();
        setExamType(data.result.examType);
        setQuestions(data.questions || []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [router, sessionId]);

  const totalCount = questions.length;
  const correctCount = questions.filter((q) => q.result === "CORRECT").length;
  const incorrectCount = questions.filter((q) => q.result === "INCORRECT").length;
  const unansweredCount = questions.filter((q) => q.result === "UNANSWERED").length;
  const accuracyPct = totalCount > 0 ? Math.round((correctCount / totalCount) * 100) : 0;

  const filtered =
    filter === "ALL" ? questions : questions.filter((q) => q.result === filter);

  return (
    <div className="min-h-screen bg-[#0B0F19]">
      <Navbar />
      <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link
              href={`/results/${sessionId}`}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#60A5FA] hover:underline mb-2"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              {t.backToResults}
            </Link>
            <h1 className="text-2xl font-bold text-white">
              {examType} — {t.detailedAnalysisTitle}
            </h1>
            <p className="text-sm text-gray-400 mt-1">{t.analysisSubtitle}</p>
          </div>

          <div className="flex flex-wrap gap-1.5 rounded-xl border border-white/10 bg-[#111827] p-1">
            {(["ALL", "INCORRECT", "CORRECT", "UNANSWERED"] as const).map((tab) => {
              const count =
                tab === "ALL"
                  ? totalCount
                  : tab === "INCORRECT"
                    ? incorrectCount
                    : tab === "CORRECT"
                      ? correctCount
                      : unansweredCount;
              return (
                <button
                  key={tab}
                  onClick={() => setFilter(tab)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    filter === tab
                      ? "bg-[#3776AB] text-white"
                      : "text-gray-400 hover:text-white"
                  }`}
                >
                  {tab === "ALL"
                    ? t.tabAll
                    : tab === "INCORRECT"
                      ? t.tabIncorrect
                      : tab === "CORRECT"
                        ? t.tabCorrect
                        : t.tabUnanswered}{" "}
                  ({count})
                </button>
              );
            })}
          </div>
        </div>

        {/* Summary Strip */}
        {!loading && totalCount > 0 && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            <div className="rounded-xl border border-white/[0.08] bg-[#111827] p-3.5">
              <span className="text-[11px] text-gray-400 block">{t.totalQuestionsLabel}</span>
              <span className="text-lg font-bold text-white">{totalCount}</span>
            </div>
            <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-3.5">
              <span className="text-[11px] text-emerald-400 block">{t.tabCorrect}</span>
              <span className="text-lg font-bold text-emerald-400">{correctCount}</span>
            </div>
            <div className="rounded-xl border border-red-500/20 bg-red-500/5 p-3.5">
              <span className="text-[11px] text-red-400 block">{t.tabIncorrect}</span>
              <span className="text-lg font-bold text-red-400">{incorrectCount}</span>
            </div>
            <div className="rounded-xl border border-white/[0.08] bg-[#111827] p-3.5">
              <span className="text-[11px] text-gray-400 block">{t.tabUnanswered}</span>
              <span className="text-lg font-bold text-gray-300">{unansweredCount}</span>
            </div>
            <div className="col-span-2 sm:col-span-1 rounded-xl border border-[#3776AB]/30 bg-[#3776AB]/10 p-3.5">
              <span className="text-[11px] text-[#60A5FA] block">{t.accuracyLabel}</span>
              <span className="text-lg font-bold text-white">{accuracyPct}%</span>
            </div>
          </div>
        )}

        {/* Quick Question Jump Pills */}
        {filtered.length > 0 && (
          <div className="flex flex-wrap gap-1.5 rounded-2xl border border-white/[0.08] bg-[#111827] p-4">
            {filtered.map((q) => (
              <a
                key={q.questionId}
                href={`#q-${q.number}`}
                className={`flex h-8 w-8 items-center justify-center rounded-lg border text-xs font-bold transition-transform hover:scale-105 ${
                  q.result === "CORRECT"
                    ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                    : q.result === "INCORRECT"
                      ? "border-red-500/40 bg-red-500/15 text-red-300"
                      : "border-white/15 bg-[#0B0F19] text-gray-400"
                }`}
              >
                {q.number}
              </a>
            ))}
          </div>
        )}

        {loading ? (
          <div className="py-16 flex justify-center text-gray-400">
            <Loader2 className="h-6 w-6 animate-spin mr-2" />
            {t.loadingAnalysis}
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-[#111827] p-12 text-center text-sm text-gray-400">
            {t.noQuestionsInFilter}
          </div>
        ) : (
          <div className="space-y-6">
            {filtered.map((q) => {
              const badge =
                q.result === "CORRECT"
                  ? {
                      text: t.statusCorrect,
                      cls: "border-emerald-500/40 bg-emerald-500/15 text-emerald-400",
                      Icon: CheckCircle2,
                    }
                  : q.result === "INCORRECT"
                    ? {
                        text: t.statusIncorrect,
                        cls: "border-red-500/40 bg-red-500/15 text-red-400",
                        Icon: XCircle,
                      }
                    : {
                        text: t.statusUnanswered,
                        cls: "border-white/15 bg-white/5 text-gray-300",
                        Icon: MinusCircle,
                      };

              return (
                <div
                  id={`q-${q.number}`}
                  key={q.questionId}
                  className="rounded-2xl border border-white/10 bg-[#111827] p-6 sm:p-8 shadow-xl space-y-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-lg bg-white/[0.06] px-3 py-1 text-xs font-bold text-white">
                        {t.questionLabel} #{q.number}
                      </span>
                      <span className="rounded-lg bg-[#3776AB]/20 px-2.5 py-1 text-xs font-medium text-[#60A5FA]">
                        {localizeTopic(q.topic, lang)}
                      </span>
                      <span className="rounded-lg border border-white/10 px-2.5 py-1 text-xs text-gray-400">
                        {localizeDifficulty(q.difficulty, lang)}
                      </span>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${badge.cls}`}
                    >
                      <badge.Icon className="h-3.5 w-3.5" />
                      {badge.text}
                    </span>
                  </div>

                  <p className="text-base text-white whitespace-pre-wrap leading-relaxed">
                    {localizeQuestionText(q.questionText, lang)}
                  </p>

                  {q.codeSnippet && <PythonCodeBlock code={q.codeSnippet} showCopy />}

                  {q.options.length > 0 ? (
                    <div className="space-y-2.5">
                      {q.options.map((opt) => {
                        const isCorrect = q.correctAnswers.includes(opt.id);
                        const isSelected = q.selectedAnswers.includes(opt.id);

                        let borderCls = "border-white/10 bg-[#0B0F19] text-gray-300";
                        if (isCorrect) {
                          borderCls =
                            "border-emerald-500/50 bg-emerald-500/15 text-emerald-100";
                        } else if (isSelected && !isCorrect) {
                          borderCls = "border-red-500/50 bg-red-500/15 text-red-100";
                        }

                        return (
                          <div
                            key={opt.id}
                            className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm font-mono ${borderCls}`}
                          >
                            <span>
                              <strong className="mr-2">{opt.id}.</strong>
                              {localizeOptionText(opt.text, lang)}
                              {opt.matchTarget ? ` -> ${opt.matchTarget}` : ""}
                            </span>
                            <div className="flex items-center gap-2 text-xs font-sans font-semibold shrink-0">
                              {isSelected && (
                                <span className="rounded bg-white/10 px-2 py-0.5 text-white">
                                  {t.yourAnswer}
                                </span>
                              )}
                              {isCorrect && (
                                <span className="rounded bg-emerald-500/25 px-2 py-0.5 text-emerald-300">
                                  {t.correctAnswer}
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 font-mono text-sm">
                      <div className="rounded-xl border border-white/10 bg-[#0B0F19] p-3">
                        <span className="block text-xs font-sans text-gray-400 mb-1">
                          {t.yourAnswer}
                        </span>
                        <span className={q.result === "CORRECT" ? "text-emerald-400" : "text-red-400"}>
                          {q.selectedAnswers.join(", ") || t.noAnswerProvided}
                        </span>
                      </div>
                      <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3">
                        <span className="block text-xs font-sans text-emerald-300 mb-1">
                          {t.correctAnswer}
                        </span>
                        <span className="text-emerald-300">{q.correctAnswers.join(", ")}</span>
                      </div>
                    </div>
                  )}

                  <div className="rounded-xl border border-[#3776AB]/30 bg-[#3776AB]/10 p-4 space-y-2.5">
                    <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#60A5FA]">
                      <BookOpen className="h-4 w-4" />
                      {t.explanationLabel}
                    </div>

                    {q.result === "INCORRECT" && q.selectedAnswers.length > 0 && (
                      <p className="text-xs text-red-300 flex items-center gap-1.5">
                        <XCircle className="h-3.5 w-3.5 shrink-0" />
                        <span>
                          {t.youSelectedPrefix}{" "}
                          <strong>{q.selectedAnswers.join(", ")}</strong>
                          {t.whereasCorrectIs}{" "}
                          <strong className="text-emerald-300">
                            {q.correctAnswers.join(", ")}
                          </strong>
                          .
                        </span>
                      </p>
                    )}

                    {q.result === "UNANSWERED" && (
                      <p className="text-xs text-amber-300 flex items-center gap-1.5">
                        <MinusCircle className="h-3.5 w-3.5 shrink-0" />
                        <span>
                          {t.youDidNotAnswer}{" "}
                          <strong className="text-emerald-300">
                            {q.correctAnswers.join(", ")}
                          </strong>
                          .
                        </span>
                      </p>
                    )}

                    {q.result === "CORRECT" && (
                      <p className="text-xs text-emerald-300 flex items-center gap-1.5">
                        <Sparkles className="h-3.5 w-3.5 shrink-0" />
                        <span>
                          {t.correctSummaryPrefix}{" "}
                          <strong>{q.correctAnswers.join(", ")}</strong>.
                        </span>
                      </p>
                    )}

                    {q.explanation && (
                      <p className="text-sm leading-relaxed text-gray-200 whitespace-pre-wrap">
                        {localizeExplanation(q.explanation, lang)}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
