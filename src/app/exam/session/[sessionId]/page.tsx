"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  Flag,
  Loader2,
  Maximize2,
  Minimize2,
  Send,
  ShieldAlert,
  X,
} from "lucide-react";
import { PythonCodeBlock } from "@/components/PythonCodeBlock";
import { formatSeconds } from "@/lib/utils";
import { useLanguage, type Lang } from "@/lib/i18n";
import { localizeTopic, localizeDifficulty, localizeQuestionText, localizeOptionText } from "@/lib/localize-question";
import {
  getLocalSession,
  isLocalSessionId,
  recordLocalViolation,
  submitLocalSession,
  updateLocalSessionAnswers,
} from "@/lib/local-exam-store";

interface ExamQuestion {
  index: number;
  id: string;
  examType: "PCEP" | "PCAP";
  topic: string;
  difficulty: string;
  questionType:
    | "single_choice"
    | "multiple_choice"
    | "true_false"
    | "code_output"
    | "fill_in_blank"
    | "matching";
  questionText: string;
  codeSnippet: string | null;
  options: Array<{ id: string; text: string; matchTarget?: string }>;
}

export default function ActiveExamPage() {
  const params = useParams<{ sessionId: string }>();
  const router = useRouter();
  const { lang, setLang, t } = useLanguage();
  const sessionId = params.sessionId;

  const [loading, setLoading] = useState(true);
  const [examType, setExamType] = useState<"PCEP" | "PCAP">("PCEP");
  const [questions, setQuestions] = useState<ExamQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [userAnswers, setUserAnswers] = useState<Record<string, string[]>>({});
  const [flaggedIds, setFlaggedIds] = useState<string[]>([]);
  const [remainingSeconds, setRemainingSeconds] = useState<number>(0);
  const [violationCount, setViolationCount] = useState(0);
  const [violationLimit, setViolationLimit] = useState(3);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [warningModal, setWarningModal] = useState<string | null>(null);
  const [terminatedModal, setTerminatedModal] = useState<string | null>(null);
  const [timeBanner, setTimeBanner] = useState<string | null>(null);
  const [reviewDrawerOpen, setReviewDrawerOpen] = useState(false);
  const [savingStatus, setSavingStatus] = useState<"idle" | "saving" | "saved">("idle");

  const answersRef = useRef(userAnswers);
  const flaggedRef = useRef(flaggedIds);
  const expiresAtRef = useRef<number>(0);
  const submittingRef = useRef(false);
  const mountedAtRef = useRef<number>(Date.now());
  const lastViolationAtRef = useRef<number>(0);
  const warned5MinRef = useRef(false);
  const warned1MinRef = useRef(false);

  answersRef.current = userAnswers;
  flaggedRef.current = flaggedIds;

  const syncAnswers = useCallback(
    async (nextAnswers?: Record<string, string[]>, nextFlagged?: string[]) => {
      if (isLocalSessionId(sessionId)) {
        setSavingStatus("saving");
        updateLocalSessionAnswers(
          sessionId,
          nextAnswers ?? answersRef.current,
          nextFlagged ?? flaggedRef.current
        );
        setSavingStatus("saved");
        return;
      }
      try {
        setSavingStatus("saving");
        const res = await fetch(`/api/exams/session/${sessionId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            userAnswers: nextAnswers ?? answersRef.current,
            flaggedQuestionIds: nextFlagged ?? flaggedRef.current,
          }),
        });
        if (res.status === 409) {
          router.push(`/results/${sessionId}`);
          return;
        }
        setSavingStatus("saved");
      } catch {
        setSavingStatus("idle");
      }
    },
    [router, sessionId]
  );

  const handleAutoSubmit = useCallback(async () => {
    if (submittingRef.current) return;
    submittingRef.current = true;
    if (isLocalSessionId(sessionId)) {
      submitLocalSession(sessionId, answersRef.current, flaggedRef.current, "Exam time limit expired.");
      if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      }
      router.push(`/results/${sessionId}`);
      return;
    }
    await fetch(`/api/exams/session/${sessionId}/submit`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        userAnswers: answersRef.current,
        flaggedQuestionIds: flaggedRef.current,
      }),
    });
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
    router.push(`/results/${sessionId}`);
  }, [router, sessionId]);

  // Load & restore active exam session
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
      setViolationCount(local.violationCount || 0);
      setViolationLimit(local.violationLimit ?? 3);
      expiresAtRef.current = new Date(local.expiresAt).getTime();
      setRemainingSeconds(rem);
      setIsFullscreen(Boolean(document.fullscreenElement));
      setLoading(false);
      return;
    }
    fetch(`/api/exams/session/${sessionId}`, { cache: "no-store" })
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
        if (data.completed) {
          router.push(`/results/${sessionId}`);
          return;
        }
        setExamType(data.session.examType);
        setQuestions(data.questions || []);
        setUserAnswers(data.session.userAnswers || {});
        setFlaggedIds(data.session.flaggedQuestionIds || []);
        setViolationCount(data.session.violationCount || 0);
        setViolationLimit(data.config?.violationLimit ?? 3);
        expiresAtRef.current = new Date(data.session.expiresAt).getTime();
        setRemainingSeconds(data.session.remainingSeconds ?? 0);
        setIsFullscreen(Boolean(document.fullscreenElement));
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [router, sessionId]);

  // Real-time countdown synced with server expiresAt
  useEffect(() => {
    if (loading || terminatedModal) return;
    const interval = setInterval(() => {
      const secs = Math.max(0, Math.floor((expiresAtRef.current - Date.now()) / 1000));
      setRemainingSeconds(secs);

      if (secs <= 300 && secs > 60 && !warned5MinRef.current) {
        warned5MinRef.current = true;
        setTimeBanner("5 minutes remaining! Please review your answers.");
      }
      if (secs <= 60 && secs > 0 && !warned1MinRef.current) {
        warned1MinRef.current = true;
        setTimeBanner("Less than 1 minute remaining! Exam will auto-submit at 00:00:00.");
      }
      if (secs <= 0 && expiresAtRef.current > 0) {
        clearInterval(interval);
        handleAutoSubmit();
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [loading, terminatedModal, handleAutoSubmit]);

  // Periodic autosave every 15 seconds
  useEffect(() => {
    if (loading) return;
    const id = setInterval(() => {
      syncAnswers();
    }, 15000);
    return () => clearInterval(id);
  }, [loading, syncAnswers]);

  // Record monitoring event helper (debounced 1.5s to avoid double-firing blur+visibility)
  const recordViolation = useCallback(
    async (
      eventType: "FULLSCREEN_EXIT" | "TAB_SWITCH" | "WINDOW_BLUR" | "NAVIGATION_ATTEMPT",
      details: string
    ) => {
      if (submittingRef.current || terminatedModal) return;
      // Ignore initial 2s mount window
      if (Date.now() - mountedAtRef.current < 2000) return;
      if (Date.now() - lastViolationAtRef.current < 1500) return;
      lastViolationAtRef.current = Date.now();

      if (isLocalSessionId(sessionId)) {
        const data = recordLocalViolation(sessionId, eventType, details);
        setViolationCount(data.violationCount);
        if (data.terminated) {
          setTerminatedModal(data.reason || "Maximum allowed violations exceeded.");
          if (document.fullscreenElement) {
            document.exitFullscreen().catch(() => {});
          }
          return;
        }
        setWarningModal(
          `WARNING: You have left the exam environment. Violation ${data.violationCount} of ${data.violationLimit}.`
        );
        return;
      }
      try {
        const res = await fetch(`/api/exams/session/${sessionId}/monitor`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ eventType, details }),
        });
        const data = await res.json();
        if (typeof data.violationCount === "number") {
          setViolationCount(data.violationCount);
        }
        if (data.terminated) {
          setTerminatedModal(
            data.terminationReason || "Maximum allowed violations exceeded."
          );
          if (document.fullscreenElement) {
            document.exitFullscreen().catch(() => {});
          }
          return;
        }
        setWarningModal(
          `WARNING: You have left the exam environment. Violation ${
            data.violationCount ?? violationCount + 1
          } of ${data.violationLimit ?? violationLimit}.`
        );
      } catch {
        // ignore network error on monitor ping
      }
    },
    [sessionId, terminatedModal, violationCount, violationLimit]
  );

  // Browser Monitoring Listeners (Fullscreen API, Page Visibility API, Focus/Blur, Unload)
  useEffect(() => {
    if (loading) return;

    function onFullscreenChange() {
      const fs = Boolean(document.fullscreenElement);
      setIsFullscreen(fs);
      if (fs) {
        if (isLocalSessionId(sessionId)) return;
        fetch(`/api/exams/session/${sessionId}/monitor`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            eventType: "FULLSCREEN_REENTER",
            details: "User re-entered fullscreen mode.",
          }),
        }).catch(() => {});
      } else {
        recordViolation("FULLSCREEN_EXIT", "User exited fullscreen mode.");
      }
    }

    function onVisibilityChange() {
      if (document.hidden) {
        recordViolation("TAB_SWITCH", "Browser tab became hidden.");
      }
    }

    function onWindowBlur() {
      recordViolation("WINDOW_BLUR", "Exam window lost focus.");
    }

    function onBeforeUnload(e: BeforeUnloadEvent) {
      if (!submittingRef.current) {
        e.preventDefault();
        e.returnValue = "";
      }
    }

    document.addEventListener("fullscreenchange", onFullscreenChange);
    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("blur", onWindowBlur);
    window.addEventListener("beforeunload", onBeforeUnload);

    return () => {
      document.removeEventListener("fullscreenchange", onFullscreenChange);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("blur", onWindowBlur);
      window.removeEventListener("beforeunload", onBeforeUnload);
    };
  }, [loading, recordViolation, sessionId]);

  async function requestFullscreen() {
    try {
      if (document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen();
      }
    } catch {
      // ignore
    }
  }

  function handleSelectOption(q: ExamQuestion, optionId: string) {
    setUserAnswers((prev) => {
      const current = prev[q.id] || [];
      let nextForQ: string[];
      if (q.questionType === "multiple_choice") {
        nextForQ = current.includes(optionId)
          ? current.filter((id) => id !== optionId)
          : [...current, optionId];
      } else {
        nextForQ = [optionId];
      }
      const next = { ...prev, [q.id]: nextForQ };
      syncAnswers(next, flaggedRef.current);
      return next;
    });
  }

  function handleTextAnswer(q: ExamQuestion, value: string) {
    setUserAnswers((prev) => {
      const next = { ...prev, [q.id]: value.trim() === "" ? [] : [value] };
      return next;
    });
  }

  function handleMatchingAnswer(q: ExamQuestion, leftId: string, targetValue: string) {
    setUserAnswers((prev) => {
      const current = prev[q.id] || [];
      const prefix = `${leftId}:`;
      const filtered = current.filter((item) => !item.startsWith(prefix));
      const nextForQ = targetValue ? [...filtered, `${leftId}:${targetValue}`] : filtered;
      const next = { ...prev, [q.id]: nextForQ };
      syncAnswers(next, flaggedRef.current);
      return next;
    });
  }

  function toggleFlag(qId: string) {
    setFlaggedIds((prev) => {
      const next = prev.includes(qId)
        ? prev.filter((id) => id !== qId)
        : [...prev, qId];
      syncAnswers(answersRef.current, next);
      return next;
    });
  }

  async function goToSubmitConfirmation() {
    submittingRef.current = true;
    await syncAnswers();
    router.push(`/exam/session/${sessionId}/submit`);
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0B0F19] text-gray-300">
        <Loader2 className="h-7 w-7 animate-spin mr-3 text-[#3776AB]" />
        Initializing proctored exam environment...
      </div>
    );
  }

  if (terminatedModal) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#0B0F19] px-4">
        <div className="max-w-md rounded-2xl border border-red-500/40 bg-[#111827] p-8 text-center shadow-2xl">
          <ShieldAlert className="mx-auto h-12 w-12 text-red-400" />
          <h1 className="mt-4 text-2xl font-bold text-white">Exam Terminated</h1>
          <p className="mt-2 text-sm text-gray-300">{terminatedModal}</p>
          <p className="mt-2 text-xs text-gray-400">
            Your recorded answers have been automatically saved and graded.
          </p>
          <button
            onClick={() => router.push(`/results/${sessionId}`)}
            className="mt-6 w-full rounded-xl bg-red-600 py-3 text-sm font-bold text-white hover:bg-red-500"
          >
            View Exam Results
          </button>
        </div>
      </div>
    );
  }

  const currentQuestion = questions[currentIndex];
  const answeredCount = questions.filter((q) => (userAnswers[q.id]?.length ?? 0) > 0).length;
  const progressPct =
    questions.length > 0 ? Math.round((answeredCount / questions.length) * 100) : 0;

  return (
    <div className="flex min-h-screen flex-col bg-[#0B0F19] text-gray-100 select-none">
      {/* Warning Modal */}
      {warningModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-4 backdrop-blur-sm">
          <div className="max-w-md rounded-2xl border border-amber-500/40 bg-[#111827] p-6 shadow-2xl">
            <div className="flex items-center gap-3 text-amber-400">
              <AlertTriangle className="h-6 w-6 shrink-0" />
              <h2 className="text-lg font-bold">Exam Environment Warning</h2>
            </div>
            <p className="mt-3 text-sm text-gray-200">{warningModal}</p>
            <div className="mt-5 flex justify-end gap-3">
              {!isFullscreen && (
                <button
                  onClick={async () => {
                    await requestFullscreen();
                    setWarningModal(null);
                  }}
                  className="rounded-xl bg-[#3776AB] px-4 py-2 text-xs font-bold text-white hover:bg-[#4B8BBE]"
                >
                  Re-enter Fullscreen
                </button>
              )}
              <button
                onClick={() => setWarningModal(null)}
                className="rounded-xl border border-white/10 px-4 py-2 text-xs font-semibold text-gray-300 hover:bg-white/5"
              >
                Acknowledge
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Review Drawer Modal */}
      {reviewDrawerOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 px-4 backdrop-blur-sm">
          <div className="w-full max-w-2xl rounded-2xl border border-white/10 bg-[#111827] p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
              <h2 className="text-lg font-bold text-white">{t.questionNavigator}</h2>
              <button
                onClick={() => setReviewDrawerOpen(false)}
                className="rounded-lg p-1 text-gray-400 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-4 grid grid-cols-5 sm:grid-cols-8 gap-2 max-h-80 overflow-y-auto">
              {questions.map((q, idx) => {
                const isAns = (userAnswers[q.id]?.length ?? 0) > 0;
                const isFlag = flaggedIds.includes(q.id);
                return (
                  <button
                    key={q.id}
                    onClick={() => {
                      setCurrentIndex(idx);
                      setReviewDrawerOpen(false);
                    }}
                    className={`relative rounded-lg border py-2 text-xs font-bold transition-colors ${
                      idx === currentIndex
                        ? "border-[#FFD43B] bg-[#FFD43B]/20 text-[#FFD43B]"
                        : isAns
                          ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                          : "border-white/10 bg-[#0B0F19] text-gray-400"
                    }`}
                  >
                    {idx + 1}
                    {isFlag && (
                      <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-[#FFD43B]" />
                    )}
                  </button>
                );
              })}
            </div>
            <div className="mt-5 flex justify-end gap-3 border-t border-white/[0.08] pt-4">
              <button
                onClick={() => setReviewDrawerOpen(false)}
                className="rounded-xl border border-white/10 px-4 py-2 text-xs font-semibold text-gray-300"
              >
                Close
              </button>
              <button
                onClick={goToSubmitConfirmation}
                className="rounded-xl bg-[#3776AB] px-5 py-2 text-xs font-bold text-white hover:bg-[#4B8BBE]"
              >
                Proceed to Submit
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TOP BAR */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#111827]/95 px-4 py-3 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="rounded-lg bg-[#3776AB]/25 px-2.5 py-1 text-xs font-bold text-[#60A5FA]">
              {examType}
            </span>
            <h1 className="text-sm font-bold text-white hidden sm:block">
              Python Certification Mock Exam
            </h1>
            <span className="text-xs text-gray-400">
              {savingStatus === "saving"
                ? "Saving..."
                : savingStatus === "saved"
                  ? "Autosaved"
                  : ""}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3 sm:gap-5">
            {/* Answered & Progress */}
            <div className="text-xs text-gray-300">
              <span className="font-semibold text-white">{answeredCount}</span>/{questions.length}{" "}
              answered ({progressPct}%)
            </div>

            {/* Fullscreen Status */}
            <button
              onClick={requestFullscreen}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold ${
                isFullscreen
                  ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
                  : "border-amber-500/40 bg-amber-500/15 text-amber-300 animate-pulse"
              }`}
            >
              {isFullscreen ? (
                <>
                  <Minimize2 className="h-3.5 w-3.5" />
                  Fullscreen
                </>
              ) : (
                <>
                  <Maximize2 className="h-3.5 w-3.5" />
                  Enter Fullscreen
                </>
              )}
            </button>

            {/* Violation Counter */}
            <div
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold ${
                violationCount > 0
                  ? "border-red-500/40 bg-red-500/15 text-red-300"
                  : "border-white/10 bg-white/[0.04] text-gray-300"
              }`}
            >
              <AlertTriangle className="h-3.5 w-3.5" />
              Violations: {violationCount}/{violationLimit}
            </div>

            {/* Countdown Timer */}
            <div
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-mono text-sm font-bold ${
                remainingSeconds < 60
                  ? "border-red-500/60 bg-red-500/20 text-red-400 animate-pulse"
                  : remainingSeconds <= 300
                    ? "border-amber-500/50 bg-amber-500/15 text-amber-300"
                    : "border-white/15 bg-[#0B0F19] text-white"
              }`}
            >
              <Clock className="h-4 w-4" />
              {formatSeconds(remainingSeconds)}
            </div>
          </div>
        </div>
      </header>

      {timeBanner && (
        <div className="bg-amber-500/15 border-b border-amber-500/30 px-4 py-2 text-center text-xs font-semibold text-amber-300">
          {timeBanner}
        </div>
      )}

      {/* MAIN EXAM BODY */}
      <div className="mx-auto flex w-full max-w-[1600px] flex-1 flex-col lg:flex-row">
        {/* LEFT SIDEBAR: Question Grid */}
        <aside className="w-full border-b border-white/[0.08] bg-[#111827]/60 p-4 lg:w-72 lg:border-b-0 lg:border-r">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-gray-400">
              Question Navigator
            </h2>
            <span className="text-xs text-gray-500">{questions.length} total</span>
          </div>

          <div className="grid grid-cols-6 sm:grid-cols-10 lg:grid-cols-5 gap-2">
            {questions.map((q, idx) => {
              const isCurrent = idx === currentIndex;
              const isAnswered = (userAnswers[q.id]?.length ?? 0) > 0;
              const isFlagged = flaggedIds.includes(q.id);

              return (
                <button
                  key={q.id}
                  onClick={() => setCurrentIndex(idx)}
                  className={`relative flex h-9 items-center justify-center rounded-lg border text-xs font-bold transition-all ${
                    isCurrent
                      ? "border-[#FFD43B] bg-[#3776AB] text-white ring-2 ring-[#FFD43B]/40"
                      : isAnswered
                        ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                        : "border-white/10 bg-[#0B0F19] text-gray-400 hover:border-white/25"
                  }`}
                >
                  {idx + 1}
                  {isFlagged && (
                    <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-[#FFD43B]" />
                  )}
                </button>
              );
            })}
          </div>

          <div className="mt-5 space-y-2 border-t border-white/[0.08] pt-4 text-xs text-gray-400">
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded bg-emerald-500/30 border border-emerald-500/50" />
              Answered
            </div>
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded bg-[#0B0F19] border border-white/15" />
              Unanswered
            </div>
            <div className="flex items-center gap-2">
              <span className="h-3 w-3 rounded-full bg-[#FFD43B]" />
              Flagged for Review
            </div>
          </div>
        </aside>

        {/* MAIN QUESTION AREA */}
        <main className="flex-1 overflow-y-auto p-5 sm:p-8 lg:p-10">
          {currentQuestion ? (
            <div className="mx-auto max-w-4xl space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-lg bg-white/[0.06] px-3 py-1 text-xs font-bold text-white">
                    Question {currentIndex + 1} of {questions.length}
                  </span>
                  <span className="rounded-lg bg-[#3776AB]/20 px-2.5 py-1 text-xs font-medium text-[#60A5FA]">
                    {localizeTopic(currentQuestion.topic, lang)}
                  </span>
                  <span className="rounded-lg border border-white/10 px-2.5 py-1 text-xs text-gray-400">
                    {localizeDifficulty(currentQuestion.difficulty, lang)}
                  </span>
                  <span className="rounded-lg border border-white/10 px-2.5 py-1 text-xs text-gray-400 uppercase">
                    {currentQuestion.questionType.replace(/_/g, " ")}
                  </span>
                </div>

                <button
                  onClick={() => toggleFlag(currentQuestion.id)}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors ${
                    flaggedIds.includes(currentQuestion.id)
                      ? "border-[#FFD43B]/60 bg-[#FFD43B]/15 text-[#FFD43B]"
                      : "border-white/10 text-gray-400 hover:text-white"
                  }`}
                >
                  <Flag className="h-3.5 w-3.5" />
                  {flaggedIds.includes(currentQuestion.id) ? t.flaggedQuestion : t.flagQuestion}
                </button>
              </div>

              <div className="rounded-2xl border border-white/10 bg-[#111827] p-6 sm:p-8 shadow-xl space-y-6">
                <p className="text-base sm:text-lg leading-relaxed text-white whitespace-pre-wrap">
                  {localizeQuestionText(currentQuestion.questionText, lang)}
                </p>

                {currentQuestion.codeSnippet && (
                  <PythonCodeBlock code={currentQuestion.codeSnippet} />
                )}

                {/* Question Type Inputs */}
                {currentQuestion.questionType === "fill_in_blank" ? (
                  <div className="space-y-2">
                    <label className="block text-xs font-semibold uppercase tracking-wider text-gray-400">
                      Your Answer
                    </label>
                    <input
                      type="text"
                      value={userAnswers[currentQuestion.id]?.[0] ?? ""}
                      onChange={(e) => handleTextAnswer(currentQuestion, e.target.value)}
                      onBlur={() => syncAnswers()}
                      placeholder="Type the exact output or missing code..."
                      className="w-full rounded-xl border border-white/15 bg-[#0B0F19] px-4 py-3 font-mono text-sm text-white focus:border-[#3776AB] focus:outline-none"
                    />
                  </div>
                ) : currentQuestion.questionType === "matching" ? (
                  <div className="space-y-3">
                    <p className="text-xs text-gray-400">
                      Match each item on the left with its corresponding target:
                    </p>
                    {currentQuestion.options.map((opt) => {
                      const targets = currentQuestion.options
                        .map((o) => o.matchTarget)
                        .filter(Boolean) as string[];
                      const currentPair = (userAnswers[currentQuestion.id] || []).find((x) =>
                        x.startsWith(`${opt.id}:`)
                      );
                      const selectedTarget = currentPair ? currentPair.split(":").slice(1).join(":") : "";
                      return (
                        <div
                          key={opt.id}
                          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#0B0F19] p-4"
                        >
                          <span className="text-sm font-medium text-white">{localizeOptionText(opt.text, lang)}</span>
                          <select
                            value={selectedTarget}
                            onChange={(e) =>
                              handleMatchingAnswer(currentQuestion, opt.id, e.target.value)
                            }
                            className="rounded-lg border border-white/15 bg-[#111827] px-3 py-2 text-sm text-white focus:border-[#3776AB] focus:outline-none"
                          >
                            <option value="">Select match...</option>
                            {targets.map((t, idx) => (
                              <option key={idx} value={t}>
                                {t}
                              </option>
                            ))}
                          </select>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="space-y-3">
                    {currentQuestion.questionType === "multiple_choice" && (
                      <p className="text-xs font-medium text-[#60A5FA]">
                        Multiple-choice: select all answers that apply.
                      </p>
                    )}
                    {currentQuestion.options.map((opt) => {
                      const selected = (userAnswers[currentQuestion.id] || []).includes(opt.id);
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => handleSelectOption(currentQuestion, opt.id)}
                          className={`flex w-full items-start gap-3.5 rounded-xl border p-4 text-left transition-all ${
                            selected
                              ? "border-[#3776AB] bg-[#3776AB]/20 text-white shadow-md shadow-[#3776AB]/10"
                              : "border-white/10 bg-[#0B0F19] text-gray-200 hover:border-white/25 hover:bg-white/[0.03]"
                          }`}
                        >
                          <span
                            className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center border text-xs font-bold ${
                              currentQuestion.questionType === "multiple_choice"
                                ? "rounded"
                                : "rounded-full"
                            } ${
                              selected
                                ? "border-[#60A5FA] bg-[#3776AB] text-white"
                                : "border-gray-600 text-gray-400"
                            }`}
                          >
                            {selected ? <CheckCircle2 className="h-3.5 w-3.5" /> : opt.id}
                          </span>
                          <span className="text-sm sm:text-base leading-relaxed font-mono">
                            {localizeOptionText(opt.text, lang)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          ) : null}
        </main>
      </div>

      {/* BOTTOM BAR */}
      <footer className="sticky bottom-0 z-30 border-t border-white/10 bg-[#111827]/95 px-4 py-3 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
              disabled={currentIndex === 0}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 px-4 py-2 text-sm font-semibold text-gray-200 hover:bg-white/5 disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" />
              {t.previous}
            </button>
            <button
              onClick={() =>
                setCurrentIndex((i) => Math.min(questions.length - 1, i + 1))
              }
              disabled={currentIndex >= questions.length - 1}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#3776AB] px-4 py-2 text-sm font-semibold text-white hover:bg-[#4B8BBE] disabled:opacity-40"
            >
              {t.next}
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-0.5 rounded-lg border border-white/10 bg-white/[0.04] p-0.5">
              {(["uz", "ru", "en"] as Lang[]).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setLang(code)}
                  className={`rounded px-2 py-1 text-[11px] font-bold transition-colors ${
                    lang === code ? "bg-[#3776AB] text-white" : "text-gray-400 hover:text-white"
                  }`}
                >
                  {code.toUpperCase()}
                </button>
              ))}
            </div>
            <button
              onClick={() => setReviewDrawerOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 px-4 py-2 text-sm font-semibold text-gray-200 hover:bg-white/5"
            >
              <Eye className="h-4 w-4 text-[#FFD43B]" />
              Review Questions
            </button>
            <button
              onClick={goToSubmitConfirmation}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-600 to-emerald-500 px-5 py-2 text-sm font-bold text-white shadow-lg shadow-emerald-600/20 hover:brightness-110"
            >
              <Send className="h-4 w-4" />
              {t.submitExam}
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
