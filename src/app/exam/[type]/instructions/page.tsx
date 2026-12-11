"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import {
  Shield,
  Maximize2,
  Clock,
  Shuffle,
  AlertTriangle,
  CheckCircle2,
  Loader2,
  Play,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { useLanguage } from "@/lib/i18n";
import { saveNewLocalSession } from "@/lib/local-exam-store";

export default function ExamInstructionsPage() {
  const params = useParams<{ type: string }>();
  const searchParams = useSearchParams();
  const router = useRouter();
  const { t } = useLanguage();

  const rawType = String(params.type || "pcep").toUpperCase();
  const examType = rawType === "PCAP" ? "PCAP" : "PCEP";
  const topicsParam = searchParams.get("topics");
  const topicFilter = topicsParam ? topicsParam.split(",").filter(Boolean) : [];

  const [config, setConfig] = useState<any>(null);
  const [agreed, setAgreed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(`/api/exams/config/${examType.toLowerCase()}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        setConfig(d.config);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [examType]);

  async function handleStartExam() {
    if (!agreed) return;
    setError("");
    setStarting(true);

    // Request browser fullscreen on direct user interaction
    try {
      if (document.documentElement.requestFullscreen && !document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      }
    } catch {
      // Fullscreen may be blocked in some embedded contexts; exam monitor tracks state
    }

    try {
      const res = await fetch("/api/exams/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          examType,
          agreedToRules: true,
          topicFilter: topicFilter.length > 0 ? topicFilter : undefined,
        }),
      });

      if (res.status === 401) {
        router.push("/");
        return;
      }

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not start exam.");
        setStarting(false);
        return;
      }

      if (data.storageMode === "local") {
        saveNewLocalSession(data);
      }
      router.push(`/exam/session/${data.sessionId}`);
    } catch {
      setError("Network error while starting exam.");
      setStarting(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#0B0F19]">
      <Navbar />
      <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        {loading ? (
          <div className="flex h-64 items-center justify-center text-gray-400">
            <Loader2 className="h-6 w-6 animate-spin mr-2" />
            {t.loadingInstructions}
          </div>
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-2xl border border-white/10 bg-[#111827] p-8 shadow-2xl"
          >
            <div className="flex items-center gap-3 border-b border-white/[0.08] pb-5">
              <div className="rounded-xl bg-[#3776AB]/20 p-3 text-[#60A5FA]">
                <Shield className="h-6 w-6" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-white">
                  {examType} Exam Instructions &amp; Monitoring Policy
                </h1>
                <p className="text-sm text-gray-400">
                  Please review all rules carefully before starting your simulation.
                </p>
              </div>
            </div>

            <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-xl border border-white/[0.08] bg-[#0B0F19] p-4">
                <p className="text-xs text-gray-400">Questions</p>
                <p className="text-lg font-bold text-white">{config?.questionCount} Questions</p>
              </div>
              <div className="rounded-xl border border-white/[0.08] bg-[#0B0F19] p-4">
                <p className="text-xs text-gray-400">Time Limit</p>
                <p className="text-lg font-bold text-white">{config?.durationMinutes} Minutes</p>
              </div>
              <div className="rounded-xl border border-white/[0.08] bg-[#0B0F19] p-4">
                <p className="text-xs text-gray-400">Passing Score</p>
                <p className="text-lg font-bold text-emerald-400">{config?.passingScore}%</p>
              </div>
            </div>

            <div className="mt-6 space-y-4 text-sm text-gray-300">
              <div className="flex items-start gap-3 rounded-xl border border-white/[0.06] bg-white/[0.02] p-4">
                <Shuffle className="h-5 w-5 shrink-0 text-[#60A5FA] mt-0.5" />
                <div>
                  <strong className="text-white">Randomized Question Selection:</strong>{" "}
                  Your exam questions and answer option orders are cryptographically randomized on
                  the server. Answers are never sent to the browser before submission.
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-xl border border-white/[0.06] bg-white/[0.02] p-4">
                <Maximize2 className="h-5 w-5 shrink-0 text-[#FFD43B] mt-0.5" />
                <div>
                  <strong className="text-white">Fullscreen &amp; Environment Monitoring:</strong>{" "}
                  Clicking START EXAM enters fullscreen mode. Exiting fullscreen, switching tabs, or
                  losing window focus is logged with a timestamp on the server. No webcam or
                  microphone is used.
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-xl border border-amber-500/20 bg-amber-500/5 p-4">
                <AlertTriangle className="h-5 w-5 shrink-0 text-amber-400 mt-0.5" />
                <div>
                  <strong className="text-amber-300">Violation Policy:</strong> You are allowed up to{" "}
                  <strong>{config?.violationLimit ?? 3}</strong> total monitoring violations (max{" "}
                  {config?.allowedFullscreenExits ?? 2} fullscreen exits,{" "}
                  {config?.allowedTabSwitches ?? 2} tab switches).
                  {config?.autoSubmitOnViolation
                    ? " Exceeding this limit will automatically terminate and submit your exam."
                    : " Violations are recorded in your exam report."}
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-xl border border-white/[0.06] bg-white/[0.02] p-4">
                <Clock className="h-5 w-5 shrink-0 text-emerald-400 mt-0.5" />
                <div>
                  <strong className="text-white">Server-Validated Timer &amp; Autosave:</strong>{" "}
                  Your answers are saved automatically. If the page refreshes, your active session
                  and remaining server time will be restored. When the timer reaches zero, the exam
                  submits automatically.
                </div>
              </div>
            </div>

            {error && (
              <div className="mt-5 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-300">
                {error}
              </div>
            )}

            <label className="mt-6 flex cursor-pointer items-center gap-3 rounded-xl border border-white/10 bg-[#0B0F19] p-4 hover:border-[#3776AB]/60 transition-colors">
              <input
                type="checkbox"
                checked={agreed}
                onChange={(e) => setAgreed(e.target.checked)}
                className="h-4 w-4 rounded border-gray-600 bg-gray-800 text-[#3776AB] focus:ring-[#3776AB]"
              />
              <span className="text-sm font-medium text-white">
                I have read and agree to the exam rules.
              </span>
              {agreed && <CheckCircle2 className="ml-auto h-4 w-4 text-emerald-400" />}
            </label>

            <div className="mt-6 flex items-center justify-between">
              <Link
                href={`/exam/${examType.toLowerCase()}`}
                className="text-sm text-gray-400 hover:text-white"
              >
                &larr; {t.backToSetup}
              </Link>
              <button
                onClick={handleStartExam}
                disabled={!agreed || starting}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#3776AB] to-[#2B5D88] px-7 py-3.5 text-sm font-bold tracking-wide text-white shadow-lg shadow-[#3776AB]/25 hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {starting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Play className="h-4 w-4" />
                )}
                START EXAM
              </button>
            </div>
          </motion.div>
        )}
      </main>
    </div>
  );
}
