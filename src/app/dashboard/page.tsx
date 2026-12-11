"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  Award,
  BarChart3,
  CheckCircle2,
  Clock,
  Code2,
  Play,
  TrendingUp,
  AlertTriangle,
  ArrowRight,
  Loader2,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { useLanguage } from "@/lib/i18n";
import { TopicPerformanceChart, type TopicStat } from "@/components/TopicPerformanceChart";
import { formatDateTime, formatSeconds } from "@/lib/utils";
import { getLocalDashboardData } from "@/lib/local-exam-store";

interface DashboardData {
  stats: {
    totalCompleted: number;
    bestScore: number;
    averageScore: number;
    passRate: number;
  };
  topicWeaknesses: TopicStat[];
  topicPerformance: TopicStat[];
  progressSeries: Array<{ label: string; percentage: number; examType: string }>;
  recentActivity: Array<{
    id: string;
    examType: "PCEP" | "PCAP";
    score: number;
    totalQuestions: number;
    percentage: number;
    passed: boolean;
    status: string;
    timeSpent: number;
    startedAt: string;
  }>;
}

export default function UserDashboardPage() {
  const router = useRouter();
  const { t } = useLanguage();
  const [user] = useState<{ username: string; role: string }>({
    username: "Candidate",
    role: "USER",
  });
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/user/dashboard", { cache: "no-store" })
      .then(async (dashRes) => {
        if (dashRes.ok) {
          const d = await dashRes.json();
          if (d?.storageMode === "local" || (d?.stats?.totalCompleted === 0 && getLocalDashboardData().stats.totalCompleted > 0)) {
            setData(getLocalDashboardData());
          } else {
            setData(d);
          }
        } else {
          setData(getLocalDashboardData());
        }
        setLoading(false);
      })
      .catch(() => {
        setData(getLocalDashboardData());
        setLoading(false);
      });
  }, [router]);

  return (
    <div className="min-h-screen bg-[#0B0F19]">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        {loading ? (
          <div className="flex h-64 items-center justify-center text-gray-400">
            <Loader2 className="h-6 w-6 animate-spin mr-2" />
            {t.loadingDashboard}
          </div>
        ) : (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-8">
            {/* Welcome Header */}
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <h1 className="text-3xl font-bold tracking-tight text-white">
                  Welcome back, <span className="text-[#FFD43B]">{user?.username}</span>
                </h1>
                <p className="mt-1 text-sm text-gray-400">
                  Track your Python certification readiness, topic mastery, and mock exam history.
                </p>
              </div>
              <div className="flex items-center gap-3">
                <Link
                  href="/exam/pcep"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#3776AB] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#4B8BBE] transition-colors"
                >
                  <Play className="h-4 w-4" />
                  Take PCEP
                </Link>
                <Link
                  href="/exam/pcap"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#FFD43B] px-4 py-2.5 text-sm font-semibold text-[#0B0F19] hover:brightness-105 transition-all"
                >
                  <Play className="h-4 w-4" />
                  Take PCAP
                </Link>
              </div>
            </div>

            {/* KPI Cards */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                {
                  label: "Exams Completed",
                  value: data?.stats.totalCompleted ?? 0,
                  icon: CheckCircle2,
                  color: "text-[#60A5FA]",
                },
                {
                  label: "Best Score",
                  value: `${data?.stats.bestScore ?? 0}%`,
                  icon: Award,
                  color: "text-[#FFD43B]",
                },
                {
                  label: "Average Score",
                  value: `${data?.stats.averageScore ?? 0}%`,
                  icon: BarChart3,
                  color: "text-emerald-400",
                },
                {
                  label: "Pass Rate",
                  value: `${data?.stats.passRate ?? 0}%`,
                  icon: TrendingUp,
                  color: "text-purple-400",
                },
              ].map((kpi) => (
                <div
                  key={kpi.label}
                  className="rounded-2xl border border-white/[0.08] bg-[#111827] p-6 shadow-lg"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                      {kpi.label}
                    </span>
                    <kpi.icon className={`h-5 w-5 ${kpi.color}`} />
                  </div>
                  <p className="mt-3 text-3xl font-bold text-white">{kpi.value}</p>
                </div>
              ))}
            </div>

            {/* Available Exams Quick Launch */}
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div className="flex items-center justify-between rounded-2xl border border-white/[0.08] bg-[#111827] p-6">
                <div className="flex items-start gap-4">
                  <div className="rounded-xl bg-[#3776AB]/20 p-3 text-[#60A5FA]">
                    <Code2 className="h-6 w-6" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-white">PCEP Mock Exam</h2>
                    <p className="mt-1 text-sm text-gray-400">
                      Certified Entry-Level Python Programmer
                    </p>
                  </div>
                </div>
                <Link
                  href="/exam/pcep"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#3776AB]/40 bg-[#3776AB]/15 px-4 py-2 text-sm font-semibold text-[#60A5FA] hover:bg-[#3776AB] hover:text-white transition-all"
                >
                  Launch
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>

              <div className="flex items-center justify-between rounded-2xl border border-white/[0.08] bg-[#111827] p-6">
                <div className="flex items-start gap-4">
                  <div className="rounded-xl bg-[#FFD43B]/15 p-3 text-[#FFD43B]">
                    <Award className="h-6 w-6" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-white">PCAP Mock Exam</h2>
                    <p className="mt-1 text-sm text-gray-400">
                      Certified Associate Python Programmer
                    </p>
                  </div>
                </div>
                <Link
                  href="/exam/pcap"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#FFD43B]/40 bg-[#FFD43B]/10 px-4 py-2 text-sm font-semibold text-[#FFD43B] hover:bg-[#FFD43B] hover:text-[#0B0F19] transition-all"
                >
                  Launch
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>

            {/* Progress Chart & Topic Weaknesses */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <div className="rounded-2xl border border-white/[0.08] bg-[#111827] p-6">
                <h2 className="text-lg font-bold text-white">Score Progress</h2>
                <p className="text-xs text-gray-400 mt-0.5">
                  Recent mock exam percentages across attempts
                </p>
                {data?.progressSeries && data.progressSeries.length > 0 ? (
                  <div className="mt-6 flex items-end gap-3 h-48 pt-4">
                    {data.progressSeries.map((pt, idx) => (
                      <div key={idx} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                        <span className="text-[11px] font-mono text-gray-300">
                          {Math.round(pt.percentage)}%
                        </span>
                        <div className="w-full max-w-[36px] rounded-t-lg bg-white/[0.06] h-32 flex items-end overflow-hidden">
                          <div
                            style={{ height: `${Math.max(4, pt.percentage)}%` }}
                            className={`w-full rounded-t-lg ${
                              pt.percentage >= 70 ? "bg-emerald-500" : "bg-[#3776AB]"
                            }`}
                          />
                        </div>
                        <span className="text-[10px] text-gray-500 truncate max-w-full">
                          {pt.examType}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="py-12 text-center text-sm text-gray-500">
                    Complete an exam to see your score progression chart.
                  </p>
                )}
              </div>

              <div className="rounded-2xl border border-white/[0.08] bg-[#111827] p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-lg font-bold text-white">Topic Weaknesses &amp; Mastery</h2>
                    <p className="text-xs text-gray-400 mt-0.5">
                      Lowest scoring topics listed first to guide your study
                    </p>
                  </div>
                  <AlertTriangle className="h-5 w-5 text-[#FFD43B]" />
                </div>
                <div className="mt-5">
                  <TopicPerformanceChart data={data?.topicWeaknesses ?? []} />
                </div>
              </div>
            </div>

            {/* Recent Activity */}
            <div className="rounded-2xl border border-white/[0.08] bg-[#111827] p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-bold text-white">Recent Exam Activity</h2>
                <Link href="/history" className="text-xs font-semibold text-[#60A5FA] hover:underline">
                  View All History
                </Link>
              </div>
              {data?.recentActivity && data.recentActivity.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-white/[0.08] text-xs uppercase text-gray-400">
                        <th className="py-3 pr-4">Exam</th>
                        <th className="py-3 pr-4">Score</th>
                        <th className="py-3 pr-4">Status</th>
                        <th className="py-3 pr-4">Duration</th>
                        <th className="py-3 pr-4">Date</th>
                        <th className="py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.06]">
                      {data.recentActivity.map((item) => (
                        <tr key={item.id} className="hover:bg-white/[0.02]">
                          <td className="py-3.5 pr-4 font-semibold text-white">
                            {item.examType}
                          </td>
                          <td className="py-3.5 pr-4 font-mono text-gray-200">
                            {item.score}/{item.totalQuestions} ({item.percentage}%)
                          </td>
                          <td className="py-3.5 pr-4">
                            <span
                              className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                item.passed
                                  ? "bg-emerald-500/15 text-emerald-400"
                                  : "bg-red-500/15 text-red-400"
                              }`}
                            >
                              {item.passed ? "PASS" : "FAIL"}
                            </span>
                          </td>
                          <td className="py-3.5 pr-4 font-mono text-xs text-gray-400">
                            <Clock className="inline h-3.5 w-3.5 mr-1" />
                            {formatSeconds(item.timeSpent)}
                          </td>
                          <td className="py-3.5 pr-4 text-xs text-gray-400">
                            {formatDateTime(item.startedAt)}
                          </td>
                          <td className="py-3.5 text-right space-x-2">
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
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="py-8 text-center text-sm text-gray-500">
                  You haven&apos;t completed any mock exams yet. Launch PCEP or PCAP above to start!
                </p>
              )}
            </div>
          </motion.div>
        )}
      </main>
    </div>
  );
}
