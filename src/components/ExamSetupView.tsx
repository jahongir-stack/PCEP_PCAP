"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Award,
  Clock,
  Code2,
  Database,
  FileCheck2,
  HelpCircle,
  Loader2,
  Play,
  ShieldAlert,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { useLanguage } from "@/lib/i18n";
import { localizeTopic } from "@/lib/localize-question";

interface ExamSetupData {
  examType: "PCEP" | "PCAP";
  config: {
    questionCount: number;
    durationMinutes: number;
    passingScore: number;
    violationLimit: number;
    randomizeQuestions: boolean;
    randomizeOptions: boolean;
  };
  availableQuestions: number;
  topicCounts: Record<string, number>;
  activeSession: { id: string; startedAt: string; expiresAt: string } | null;
}

export function ExamSetupView({ examType }: { examType: "PCEP" | "PCAP" }) {
  const router = useRouter();
  const { lang, t } = useLanguage();
  const [data, setData] = useState<ExamSetupData | null>(null);
  const [selectedTopics, setSelectedTopics] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/exams/config/${examType.toLowerCase()}`, { cache: "no-store" })
      .then(async (r) => {
        const payload = await r.json().catch(() => null);
        if (!r.ok || !payload || !payload.config) {
          throw new Error(payload?.error || `Failed to load ${examType} exam configuration.`);
        }
        return payload as ExamSetupData;
      })
      .then((d) => {
        setData(d);
        setLoading(false);
      })
      .catch((err: Error) => {
        setErrorMsg(err.message || "Could not connect to database.");
        setLoading(false);
      });
  }, [examType]);

  function toggleTopic(topic: string) {
    setSelectedTopics((prev) =>
      prev.includes(topic) ? prev.filter((t) => t !== topic) : [...prev, topic]
    );
  }

  function proceedToInstructions() {
    const query =
      selectedTopics.length > 0
        ? `?topics=${encodeURIComponent(selectedTopics.join(","))}`
        : "";
    router.push(`/exam/${examType.toLowerCase()}/instructions${query}`);
  }

  const isPcep = examType === "PCEP";
  const topicEntries = Object.entries(data?.topicCounts ?? {});

  return (
    <div className="min-h-screen bg-[#0B0F19]">
      <Navbar />
      <main className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
        {loading ? (
          <div className="flex h-64 items-center justify-center text-gray-400">
            <Loader2 className="h-6 w-6 animate-spin mr-2" />
            {t.loadingConfig}
          </div>
        ) : (
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-8">
            <div className="rounded-2xl border border-white/10 bg-[#111827] p-8 shadow-2xl">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div
                    className={`rounded-xl p-3 ${
                      isPcep ? "bg-[#3776AB]/20 text-[#60A5FA]" : "bg-[#FFD43B]/15 text-[#FFD43B]"
                    }`}
                  >
                    {isPcep ? <Code2 className="h-7 w-7" /> : <Award className="h-7 w-7" />}
                  </div>
                  <div>
                    <span className="text-xs font-bold uppercase tracking-wider text-gray-400">
                      {t.certExamSetup}
                    </span>
                    <h1 className="text-2xl font-bold text-white sm:text-3xl">
                      {isPcep ? t.pcepFull : t.pcapFull}
                    </h1>
                  </div>
                </div>
              </div>

              {errorMsg && (
                <div className="mt-6 flex items-center gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs text-red-300">
                  <ShieldAlert className="h-4 w-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {data?.activeSession && (
                <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#FFD43B]/30 bg-[#FFD43B]/10 px-5 py-4">
                  <div className="text-sm text-[#FFE873]">
                    <strong>{t.activeSessionDetected}</strong> {t.activeSessionDesc}
                  </div>
                  <Link
                    href={`/exam/session/${data.activeSession.id}`}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#FFD43B] px-4 py-2 text-xs font-bold text-[#0B0F19] hover:brightness-105"
                  >
                    <Play className="h-3.5 w-3.5" />
                    {t.resumeSession}
                  </Link>
                </div>
              )}

              <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
                <div className="rounded-xl border border-white/[0.08] bg-[#0B0F19] p-4">
                  <HelpCircle className="h-4 w-4 text-[#60A5FA]" />
                  <p className="mt-2 text-xs text-gray-400">{t.examQuestions}</p>
                  <p className="text-xl font-bold text-white">
                    {data?.config?.questionCount ?? (isPcep ? 30 : 40)}
                  </p>
                </div>
                <div className="rounded-xl border border-white/[0.08] bg-[#0B0F19] p-4">
                  <Clock className="h-4 w-4 text-[#FFD43B]" />
                  <p className="mt-2 text-xs text-gray-400">{t.duration}</p>
                  <p className="text-xl font-bold text-white">
                    {data?.config?.durationMinutes ?? (isPcep ? 40 : 65)} {t.minSuffix}
                  </p>
                </div>
                <div className="rounded-xl border border-white/[0.08] bg-[#0B0F19] p-4">
                  <FileCheck2 className="h-4 w-4 text-emerald-400" />
                  <p className="mt-2 text-xs text-gray-400">{t.passingScore}</p>
                  <p className="text-xl font-bold text-white">
                    {data?.config?.passingScore ?? 70}%
                  </p>
                </div>
                <div className="rounded-xl border border-white/[0.08] bg-[#0B0F19] p-4">
                  <Database className="h-4 w-4 text-purple-400" />
                  <p className="mt-2 text-xs text-gray-400">{t.questionPool}</p>
                  <p className="text-xl font-bold text-white">
                    {data?.availableQuestions ?? 0} {t.activeSuffix}
                  </p>
                </div>
              </div>

              <div className="mt-8">
                <h2 className="text-sm font-semibold uppercase tracking-wider text-gray-300">
                  {t.topicFilterTitle}
                </h2>
                <p className="mt-1 text-xs text-gray-400">
                  {t.topicFilterDesc}
                </p>

                {topicEntries.length > 0 && (
                  <div className="mt-4 flex flex-wrap gap-2.5">
                    {topicEntries.map(([topic, count]) => {
                      const active = selectedTopics.includes(topic);
                      return (
                        <button
                          key={topic}
                          type="button"
                          onClick={() => toggleTopic(topic)}
                          className={`rounded-xl border px-3.5 py-2 text-xs font-medium transition-all ${
                            active
                              ? "border-[#3776AB] bg-[#3776AB]/25 text-white"
                              : "border-white/10 bg-[#0B0F19] text-gray-300 hover:border-white/25"
                          }`}
                        >
                          {localizeTopic(topic, lang)}{" "}
                          <span className="ml-1 font-mono text-gray-400">({count})</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-white/[0.08] pt-6">
                <Link href="/" className="text-sm text-gray-400 hover:text-white">
                  &larr; {t.backToHome}
                </Link>
                <button
                  onClick={proceedToInstructions}
                  disabled={(data?.availableQuestions ?? 0) === 0}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#3776AB] to-[#2B5D88] px-6 py-3 text-sm font-bold text-white shadow-lg shadow-[#3776AB]/25 hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {t.continueToInstructions}
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </main>
    </div>
  );
}
