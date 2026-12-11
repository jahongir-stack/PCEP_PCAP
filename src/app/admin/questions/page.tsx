"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Search,
  Plus,
  Edit3,
  Trash2,
  Copy,
  Eye,
  Download,
  Loader2,
  X,
} from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { PythonCodeBlock } from "@/components/PythonCodeBlock";

interface QuestionItem {
  id: string;
  examType: "PCEP" | "PCAP";
  topic: string;
  difficulty: "Easy" | "Medium" | "Hard";
  questionType: string;
  questionText: string;
  codeSnippet: string | null;
  options: Array<{ id: string; text: string }>;
  correctAnswers: string[];
  explanation: string;
  isActive: boolean;
}

export default function AdminQuestionsPage() {
  const [questions, setQuestions] = useState<QuestionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [examFilter, setExamFilter] = useState("ALL");
  const [difficultyFilter, setDifficultyFilter] = useState("ALL");
  const [topicFilter, setTopicFilter] = useState("ALL");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [previewItem, setPreviewItem] = useState<QuestionItem | null>(null);

  const loadQuestions = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({
      page: String(page),
      limit: "20",
    });
    if (search.trim()) params.set("search", search.trim());
    if (examFilter !== "ALL") params.set("examType", examFilter);
    if (difficultyFilter !== "ALL") params.set("difficulty", difficultyFilter);
    if (topicFilter !== "ALL") params.set("topic", topicFilter);

    const res = await fetch(`/api/admin/questions?${params.toString()}`, {
      cache: "no-store",
    });
    if (res.ok) {
      const data = await res.json();
      setQuestions(data.questions || []);
      setTotalPages(data.pagination?.totalPages || 1);
      setTotalCount(data.pagination?.total || 0);
    }
    setLoading(false);
  }, [difficultyFilter, examFilter, page, search, topicFilter]);

  useEffect(() => {
    loadQuestions();
  }, [loadQuestions]);

  async function handleDelete(id: string) {
    if (!confirm("Are you sure you want to delete this question?")) return;
    await fetch(`/api/admin/questions/${id}`, { method: "DELETE" });
    loadQuestions();
  }

  async function handleDuplicate(id: string) {
    await fetch(`/api/admin/questions/${id}`, { method: "POST" });
    loadQuestions();
  }

  const distinctTopics = Array.from(new Set(questions.map((q) => q.topic)));

  return (
    <AdminShell>
      <div className="space-y-6">
        {/* Preview Modal */}
        {previewItem && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 px-4 backdrop-blur-sm">
            <div className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-white/10 bg-[#111827] p-6 shadow-2xl space-y-4">
              <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
                <div className="flex items-center gap-2">
                  <span className="rounded bg-[#3776AB]/25 px-2.5 py-0.5 text-xs font-bold text-[#60A5FA]">
                    {previewItem.examType}
                  </span>
                  <span className="text-xs text-gray-400">
                    {previewItem.topic} &bull; {previewItem.difficulty}
                  </span>
                </div>
                <button
                  onClick={() => setPreviewItem(null)}
                  className="rounded-lg p-1 text-gray-400 hover:text-white"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <p className="text-base text-white whitespace-pre-wrap">
                {previewItem.questionText}
              </p>
              {previewItem.codeSnippet && (
                <PythonCodeBlock code={previewItem.codeSnippet} />
              )}
              <div className="space-y-2">
                {previewItem.options.map((opt) => {
                  const isCorrect = previewItem.correctAnswers.includes(opt.id);
                  return (
                    <div
                      key={opt.id}
                      className={`rounded-xl border px-4 py-2.5 text-sm font-mono ${
                        isCorrect
                          ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-200"
                          : "border-white/10 bg-[#0B0F19] text-gray-300"
                      }`}
                    >
                      <strong>{opt.id}.</strong> {opt.text}
                    </div>
                  );
                })}
              </div>
              <div className="rounded-xl border border-[#3776AB]/30 bg-[#3776AB]/10 p-4 text-sm text-gray-200">
                <strong className="block text-xs uppercase text-[#60A5FA] mb-1">
                  Explanation
                </strong>
                {previewItem.explanation}
              </div>
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white">Question Management</h1>
            <p className="text-sm text-gray-400">
              {totalCount} questions stored in database
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <a
              href="/api/admin/questions/export?format=json"
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 px-3.5 py-2 text-xs font-semibold text-gray-200 hover:bg-white/5"
            >
              <Download className="h-3.5 w-3.5" />
              Export JSON
            </a>
            <a
              href="/api/admin/questions/export?format=xlsx"
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 px-3.5 py-2 text-xs font-semibold text-gray-200 hover:bg-white/5"
            >
              <Download className="h-3.5 w-3.5" />
              Export XLSX
            </a>
            <Link
              href="/admin/questions/editor"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#3776AB] px-4 py-2 text-sm font-semibold text-white hover:bg-[#4B8BBE]"
            >
              <Plus className="h-4 w-4" />
              Create Question
            </Link>
          </div>
        </div>

        {/* Search & Filters */}
        <div className="grid grid-cols-1 gap-3 rounded-2xl border border-white/[0.08] bg-[#111827] p-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-gray-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search question text or code..."
              className="w-full rounded-xl border border-white/10 bg-[#0B0F19] py-2 pl-9 pr-3 text-sm text-white focus:border-[#3776AB] focus:outline-none"
            />
          </div>

          <select
            value={examFilter}
            onChange={(e) => {
              setExamFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-white/10 bg-[#0B0F19] px-3 py-2 text-sm text-white focus:border-[#3776AB] focus:outline-none"
          >
            <option value="ALL">All Exams (PCEP &amp; PCAP)</option>
            <option value="PCEP">PCEP Only</option>
            <option value="PCAP">PCAP Only</option>
          </select>

          <select
            value={difficultyFilter}
            onChange={(e) => {
              setDifficultyFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-white/10 bg-[#0B0F19] px-3 py-2 text-sm text-white focus:border-[#3776AB] focus:outline-none"
          >
            <option value="ALL">All Difficulties</option>
            <option value="Easy">Easy</option>
            <option value="Medium">Medium</option>
            <option value="Hard">Hard</option>
          </select>

          <select
            value={topicFilter}
            onChange={(e) => {
              setTopicFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-white/10 bg-[#0B0F19] px-3 py-2 text-sm text-white focus:border-[#3776AB] focus:outline-none"
          >
            <option value="ALL">All Topics</option>
            {distinctTopics.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>

        {/* Questions Table */}
        <div className="rounded-2xl border border-white/[0.08] bg-[#111827] overflow-hidden">
          {loading ? (
            <div className="py-16 flex justify-center text-gray-400">
              <Loader2 className="h-6 w-6 animate-spin mr-2" />
              Loading questions...
            </div>
          ) : questions.length === 0 ? (
            <div className="py-16 text-center text-sm text-gray-400">
              No questions found. Use{" "}
              <Link href="/admin/questions/editor" className="text-[#60A5FA] hover:underline">
                Question Editor
              </Link>{" "}
              or{" "}
              <Link href="/admin/import-export" className="text-[#FFD43B] hover:underline">
                Bulk Import
              </Link>{" "}
              to add questions.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-white/[0.08] bg-white/[0.02] text-xs uppercase text-gray-400">
                    <th className="px-5 py-3.5">Exam</th>
                    <th className="px-5 py-3.5">Topic &amp; Type</th>
                    <th className="px-5 py-3.5">Question</th>
                    <th className="px-5 py-3.5">Difficulty</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {questions.map((q) => (
                    <tr key={q.id} className="hover:bg-white/[0.02]">
                      <td className="px-5 py-3.5 font-bold text-[#60A5FA]">{q.examType}</td>
                      <td className="px-5 py-3.5">
                        <div className="text-white font-medium">{q.topic}</div>
                        <div className="text-xs text-gray-500">
                          {q.questionType.replace(/_/g, " ")}
                        </div>
                      </td>
                      <td className="px-5 py-3.5 max-w-md">
                        <p className="truncate text-gray-200">{q.questionText}</p>
                      </td>
                      <td className="px-5 py-3.5 text-xs text-gray-300">{q.difficulty}</td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            onClick={() => setPreviewItem(q)}
                            title="Preview"
                            className="rounded-lg p-1.5 text-gray-400 hover:bg-white/5 hover:text-white"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          <Link
                            href={`/admin/questions/editor?id=${q.id}`}
                            title="Edit"
                            className="rounded-lg p-1.5 text-gray-400 hover:bg-white/5 hover:text-[#60A5FA]"
                          >
                            <Edit3 className="h-4 w-4" />
                          </Link>
                          <button
                            onClick={() => handleDuplicate(q.id)}
                            title="Duplicate"
                            className="rounded-lg p-1.5 text-gray-400 hover:bg-white/5 hover:text-[#FFD43B]"
                          >
                            <Copy className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(q.id)}
                            title="Delete"
                            className="rounded-lg p-1.5 text-gray-400 hover:bg-red-500/10 hover:text-red-400"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-white/[0.08] px-5 py-3 text-xs text-gray-400">
              <span>
                Page {page} of {totalPages}
              </span>
              <div className="flex gap-2">
                <button
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                  className="rounded-lg border border-white/10 px-3 py-1 disabled:opacity-40"
                >
                  Previous
                </button>
                <button
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="rounded-lg border border-white/10 px-3 py-1 disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </AdminShell>
  );
}
