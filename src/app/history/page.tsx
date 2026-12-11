"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { History, Clock, AlertTriangle, Loader2, ExternalLink } from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { useLanguage } from "@/lib/i18n";
import { formatDateTime, formatSeconds } from "@/lib/utils";
import { getLocalHistoryItems } from "@/lib/local-exam-store";

interface HistoryItem {
  id: string;
  examType: "PCEP" | "PCAP";
  score: number;
  totalQuestions: number;
  percentage: number;
  passingScore: number;
  passed: boolean | null;
  status: string;
  terminationReason: string | null;
  violationCount: number;
  timeSpent: number;
  startedAt: string;
}

export default function ExamHistoryPage() {
  const router = useRouter();
  const { t } = useLanguage();
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [filter, setFilter] = useState<"ALL" | "PCEP" | "PCAP">("ALL");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/user/history", { cache: "no-store" })
      .then(async (res) => {
        if (res.status === 401) {
          router.push("/");
          return;
        }
        const data = await res.json();
        const serverHistory = data.history || [];
        const localHistory = getLocalHistoryItems();
        setHistory(serverHistory.length > 0 ? serverHistory : localHistory);
        setLoading(false);
      })
      .catch(() => {
        setHistory(getLocalHistoryItems());
        setLoading(false);
      });
  }, [router]);

  const filtered =
    filter === "ALL" ? history : history.filter((h) => h.examType === filter);

  return (
    <div className="min-h-screen bg-[#0B0F19]">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center mb-8">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-[#3776AB]/20 p-2.5 text-[#60A5FA]">
              <History className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white">{t.historyTitle}</h1>
              <p className="text-sm text-gray-400">
                {t.historySubtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#111827] p-1">
            {(["ALL", "PCEP", "PCAP"] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => setFilter(tab)}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                  filter === tab
                    ? "bg-[#3776AB] text-white"
                    : "text-gray-400 hover:text-white"
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-white/[0.08] bg-[#111827] overflow-hidden">
          {loading ? (
            <div className="py-16 flex justify-center text-gray-400">
              <Loader2 className="h-6 w-6 animate-spin mr-2" />
              Loading exam history...
            </div>
          ) : filtered.length === 0 ? (
            <div className="py-16 text-center text-sm text-gray-400">
              No exam attempts found.{" "}
              <Link href="/" className="text-[#FFD43B] hover:underline">
                Start a mock exam
              </Link>
              .
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-white/[0.08] bg-white/[0.02] text-xs uppercase text-gray-400">
                    <th className="px-6 py-3.5">Exam</th>
                    <th className="px-6 py-3.5">Score</th>
                    <th className="px-6 py-3.5">Result</th>
                    <th className="px-6 py-3.5">Session Status</th>
                    <th className="px-6 py-3.5">Violations</th>
                    <th className="px-6 py-3.5">Time Spent</th>
                    <th className="px-6 py-3.5">Started</th>
                    <th className="px-6 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {filtered.map((item) => (
                    <tr key={item.id} className="hover:bg-white/[0.02]">
                      <td className="px-6 py-4 font-bold text-white">{item.examType}</td>
                      <td className="px-6 py-4 font-mono text-gray-200">
                        {item.status === "IN_PROGRESS"
                          ? "—"
                          : `${item.score}/${item.totalQuestions} (${item.percentage}%)`}
                      </td>
                      <td className="px-6 py-4">
                        {item.passed === null ? (
                          <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-xs font-semibold text-amber-300">
                            IN PROGRESS
                          </span>
                        ) : item.passed ? (
                          <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-semibold text-emerald-400">
                            PASS
                          </span>
                        ) : (
                          <span className="rounded-full bg-red-500/15 px-2.5 py-0.5 text-xs font-semibold text-red-400">
                            FAIL
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-xs text-gray-300">
                        {item.status}
                        {item.terminationReason && (
                          <p className="text-[11px] text-red-400 mt-0.5">
                            {item.terminationReason}
                          </p>
                        )}
                      </td>
                      <td className="px-6 py-4 text-xs">
                        {item.violationCount > 0 ? (
                          <span className="inline-flex items-center gap-1 text-amber-400">
                            <AlertTriangle className="h-3.5 w-3.5" />
                            {item.violationCount}
                          </span>
                        ) : (
                          <span className="text-gray-500">0</span>
                        )}
                      </td>
                      <td className="px-6 py-4 font-mono text-xs text-gray-400">
                        <Clock className="inline h-3.5 w-3.5 mr-1" />
                        {formatSeconds(item.timeSpent)}
                      </td>
                      <td className="px-6 py-4 text-xs text-gray-400">
                        {formatDateTime(item.startedAt)}
                      </td>
                      <td className="px-6 py-4 text-right space-x-3">
                        {item.status === "IN_PROGRESS" ? (
                          <Link
                            href={`/exam/session/${item.id}`}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[#FFD43B] hover:underline"
                          >
                            Resume
                            <ExternalLink className="h-3 w-3" />
                          </Link>
                        ) : (
                          <>
                            <Link
                              href={`/results/${item.id}`}
                              className="text-xs font-semibold text-[#60A5FA] hover:underline"
                            >
                              Results
                            </Link>
                            <Link
                              href={`/results/${item.id}/analysis`}
                              className="text-xs font-semibold text-[#FFD43B] hover:underline"
                            >
                              Analysis
                            </Link>
                          </>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
