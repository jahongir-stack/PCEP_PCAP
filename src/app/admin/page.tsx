"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Users,
  Code2,
  Award,
  CheckCircle2,
  Activity,
  BarChart3,
  TrendingUp,
  Loader2,
  Plus,
  UploadCloud,
} from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { formatDateTime } from "@/lib/utils";

interface OverviewData {
  stats: {
    totalUsers: number;
    totalPcepQuestions: number;
    totalPcapQuestions: number;
    totalCompletedExams: number;
    totalActiveExams: number;
    averageScore: number;
    passRate: number;
  };
  recentActivity: Array<{
    id: string;
    username: string;
    email: string;
    examType: string;
    score: number;
    totalQuestions: number;
    percentage: number;
    status: string;
    violationCount: number;
    startedAt: string;
  }>;
}

export default function AdminDashboardPage() {
  const [data, setData] = useState<OverviewData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/admin/overview", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        setData(d);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  return (
    <AdminShell>
      <div className="space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white sm:text-3xl">Admin Dashboard</h1>
            <p className="mt-1 text-sm text-gray-400">
              Platform metrics, question pool health, and live exam activity.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/admin/questions/editor"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#3776AB] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#4B8BBE]"
            >
              <Plus className="h-4 w-4" />
              New Question
            </Link>
            <Link
              href="/admin/import-export"
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-[#111827] px-4 py-2.5 text-sm font-semibold text-gray-200 hover:bg-white/5"
            >
              <UploadCloud className="h-4 w-4 text-[#FFD43B]" />
              Bulk Import
            </Link>
          </div>
        </div>

        {loading || !data ? (
          <div className="py-16 flex justify-center text-gray-400">
            <Loader2 className="h-6 w-6 animate-spin mr-2" />
            Loading overview...
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { label: "Registered Users", value: data.stats.totalUsers, icon: Users, color: "text-[#60A5FA]" },
                { label: "PCEP Questions", value: data.stats.totalPcepQuestions, icon: Code2, color: "text-sky-400" },
                { label: "PCAP Questions", value: data.stats.totalPcapQuestions, icon: Award, color: "text-[#FFD43B]" },
                { label: "Completed Exams", value: data.stats.totalCompletedExams, icon: CheckCircle2, color: "text-emerald-400" },
                { label: "Active Exams", value: data.stats.totalActiveExams, icon: Activity, color: "text-amber-400" },
                { label: "Average Score", value: `${data.stats.averageScore}%`, icon: BarChart3, color: "text-purple-400" },
                { label: "Pass Rate", value: `${data.stats.passRate}%`, icon: TrendingUp, color: "text-emerald-400" },
              ].map((card) => (
                <div
                  key={card.label}
                  className="rounded-2xl border border-white/[0.08] bg-[#111827] p-5 shadow-lg"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                      {card.label}
                    </span>
                    <card.icon className={`h-5 w-5 ${card.color}`} />
                  </div>
                  <p className="mt-3 text-3xl font-bold text-white">{card.value}</p>
                </div>
              ))}
            </div>

            <div className="rounded-2xl border border-white/[0.08] bg-[#111827] p-6">
              <h2 className="text-lg font-bold text-white mb-4">Recent Exam Activity</h2>
              {data.recentActivity.length === 0 ? (
                <p className="py-8 text-center text-sm text-gray-500">
                  No exam sessions recorded yet.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-white/[0.08] text-xs uppercase text-gray-400">
                        <th className="py-3 pr-4">Candidate</th>
                        <th className="py-3 pr-4">Exam</th>
                        <th className="py-3 pr-4">Score</th>
                        <th className="py-3 pr-4">Status</th>
                        <th className="py-3 pr-4">Violations</th>
                        <th className="py-3">Started</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.06]">
                      {data.recentActivity.map((act) => (
                        <tr key={act.id} className="hover:bg-white/[0.02]">
                          <td className="py-3 pr-4">
                            <div className="font-semibold text-white">{act.username}</div>
                            <div className="text-xs text-gray-500">{act.email}</div>
                          </td>
                          <td className="py-3 pr-4 font-semibold text-[#60A5FA]">
                            {act.examType}
                          </td>
                          <td className="py-3 pr-4 font-mono text-gray-200">
                            {act.status === "IN_PROGRESS"
                              ? "—"
                              : `${act.score}/${act.totalQuestions} (${act.percentage}%)`}
                          </td>
                          <td className="py-3 pr-4 text-xs text-gray-300">{act.status}</td>
                          <td className="py-3 pr-4 text-xs text-gray-300">{act.violationCount}</td>
                          <td className="py-3 text-xs text-gray-400">
                            {formatDateTime(act.startedAt)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </AdminShell>
  );
}
