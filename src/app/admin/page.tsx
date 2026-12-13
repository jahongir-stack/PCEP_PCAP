"use client";

import React, { useEffect, useState } from "react";
import {
  ShieldCheck,
  Users,
  ClipboardCheck,
  TrendingUp,
  Database,
  PlusCircle,
  Trash2,
  Power,
  LogOut,
  Loader2,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  RefreshCw,
} from "lucide-react";
import { Navbar } from "@/components/Navbar";
import { useLanguage } from "@/lib/i18n";
import { formatDateTime, formatSeconds } from "@/lib/utils";

interface AdminOverview {
  authenticated: boolean;
  adminEmail: string;
  dbConnected: boolean;
  stats: {
    totalVisitors: number;
    totalAttempts: number;
    completedCount: number;
    passedCount: number;
    passRate: number;
    avgScore: number;
    pcepQuestions: number;
    pcapQuestions: number;
  };
  passThresholds: Record<string, number>;
  recentSessions: Array<{
    id: string;
    userId: string;
    examType: "PCEP" | "PCAP";
    score: number;
    totalQuestions: number;
    percentage: number;
    status: string;
    timeSpent: number;
    violationCount: number;
    startedAt: string;
    submittedAt: string | null;
  }>;
  questions: Array<{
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
    createdAt: string;
  }>;
}

const DEFAULT_TOPICS = {
  PCEP: [
    "Basic Concepts",
    "Data Types",
    "Control Flow",
    "Data Collections",
    "Functions",
    "Exceptions",
  ],
  PCAP: [
    "Modules and Packages",
    "Exceptions",
    "Strings",
    "OOP",
    "Miscellaneous",
  ],
};

export default function AdminPage() {
  const { lang } = useLanguage();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<AdminOverview | null>(null);
  const [authInfo, setAuthInfo] = useState<{
    oauthConfigured: boolean;
    allowedEmail: string;
    errorParam: string | null;
    deniedEmail: string | null;
  }>({
    oauthConfigured: true,
    allowedEmail: "hellojahongir@gmail.com",
    errorParam: null,
    deniedEmail: null,
  });

  const [tab, setTab] = useState<"attempts" | "add" | "questions">("attempts");
  const [qFilter, setQFilter] = useState<"ALL" | "PCEP" | "PCAP">("ALL");

  // Add Question form state
  const [examType, setExamType] = useState<"PCEP" | "PCAP">("PCEP");
  const [topic, setTopic] = useState("Basic Concepts");
  const [difficulty, setDifficulty] = useState<"Easy" | "Medium" | "Hard">("Medium");
  const [questionType, setQuestionType] = useState<
    "single_choice" | "multiple_choice" | "true_false" | "code_output"
  >("single_choice");
  const [questionText, setQuestionText] = useState("");
  const [codeSnippet, setCodeSnippet] = useState("");
  const [options, setOptions] = useState([
    { id: "A", text: "" },
    { id: "B", text: "" },
    { id: "C", text: "" },
    { id: "D", text: "" },
  ]);
  const [correctAnswers, setCorrectAnswers] = useState<string[]>(["A"]);
  const [explanation, setExplanation] = useState("");
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; msg: string } | null>(null);

  const labels = {
    uz: {
      title: "Admin boshqaruv paneli",
      visitors: "Jami kirganlar",
      attempts: "Topshirilgan testlar",
      avgPass: "O‘rtacha ball / O‘tish",
      bank: "Faol savollar bazasi",
      tabAttempts: "Natijalar va tashriflar",
      tabAdd: "Savol qo‘shish",
      tabQuestions: "Savollar bazasi",
      noDbTitle: "PostgreSQL bazasi ulanmagan",
      noDbDesc:
        "Hozir savollar va natijalar brauzer keshida ishlayapti. Barcha foydalanuvchilar natijasini ko‘rish va bazaga savol qo‘shish uchun Vercel’da DATABASE_URL ulanib, `npx prisma db push && npx prisma db seed` bajarilgan bo‘lishi kerak.",
      setupTitle: "Google OAuth sozlanmagan",
      setupDesc:
        "Avtomatik faqat sizning Google akkauntingizni tanishi uchun Vercel Environment Variables bo‘limiga GOOGLE_CLIENT_ID va GOOGLE_CLIENT_SECRET qo‘shing.",
      deniedTitle: "Kirish rad etildi",
      deniedDesc: "Bu panel faqat ruxsat etilgan admin akkaunti uchun:",
      retryGoogle: "Google orqali qayta kirish",
      addSuccess: "Savol bazaga muvaffaqiyatli qo‘shildi!",
      saveQuestion: "Savolni bazaga saqlash",
      noAttempts: "Hali birorta foydalanuvchi test topshirmagan.",
      logout: "Chiqish",
    },
    ru: {
      title: "Панель администратора",
      visitors: "Всего посетителей",
      attempts: "Попыток экзамена",
      avgPass: "Средний балл / Сдача",
      bank: "Активная база вопросов",
      tabAttempts: "Результаты и визиты",
      tabAdd: "Добавить вопрос",
      tabQuestions: "База вопросов",
      noDbTitle: "База PostgreSQL не подключена",
      noDbDesc:
        "Сейчас тесты работают через локальный кэш браузера. Чтобы видеть результаты всех посетителей и сохранять новые вопросы, подключите DATABASE_URL в Vercel и выполните `npx prisma db push && npx prisma db seed`.",
      setupTitle: "Google OAuth не настроен",
      setupDesc:
        "Чтобы панель автоматически узнавала ваш Google-аккаунт, добавьте GOOGLE_CLIENT_ID и GOOGLE_CLIENT_SECRET в Vercel Environment Variables.",
      deniedTitle: "Доступ запрещён",
      deniedDesc: "Эта панель доступна только для администратора:",
      retryGoogle: "Войти через другой Google-аккаунт",
      addSuccess: "Вопрос успешно добавлен в базу!",
      saveQuestion: "Сохранить вопрос в базу",
      noAttempts: "Пока никто не проходил экзамен.",
      logout: "Выйти",
    },
    en: {
      title: "Admin Control Panel",
      visitors: "Total Visitors",
      attempts: "Exam Attempts",
      avgPass: "Avg Score / Pass Rate",
      bank: "Active Question Pool",
      tabAttempts: "Attempts & Visitors",
      tabAdd: "Add Question",
      tabQuestions: "Question Bank",
      noDbTitle: "PostgreSQL Database Not Connected",
      noDbDesc:
        "Currently running in browser localStorage fallback. Connect DATABASE_URL in Vercel and run `npx prisma db push && npx prisma db seed` to track all visitors and save new questions.",
      setupTitle: "Google OAuth Not Configured",
      setupDesc:
        "Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in Vercel Environment Variables so only your Google account can access this panel.",
      deniedTitle: "Access Denied",
      deniedDesc: "This panel is restricted to:",
      retryGoogle: "Try Another Google Account",
      addSuccess: "Question added to database!",
      saveQuestion: "Save Question to Database",
      noAttempts: "No exam attempts recorded yet.",
      logout: "Sign Out",
    },
  }[lang];

  async function loadOverview() {
    setLoading(true);
    const params = new URLSearchParams(window.location.search);
    const errorParam = params.get("error");
    const deniedEmail = params.get("email");

    try {
      const res = await fetch("/api/admin/overview", { cache: "no-store" });
      if (res.status === 401) {
        const errData = await res.json();
        setAuthInfo({
          oauthConfigured: Boolean(errData.oauthConfigured),
          allowedEmail: errData.allowedEmail || "hellojahongir@gmail.com",
          errorParam,
          deniedEmail,
        });
        if (errData.oauthConfigured && !errorParam) {
          window.location.href = "/api/auth/google";
          return;
        }
        setData(null);
        setLoading(false);
        return;
      }
      if (res.ok) {
        const json = (await res.json()) as AdminOverview;
        setData(json);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadOverview();
  }, []);

  function toggleCorrect(id: string) {
    if (questionType === "single_choice" || questionType === "true_false" || questionType === "code_output") {
      setCorrectAnswers([id]);
    } else {
      setCorrectAnswers((prev) =>
        prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
      );
    }
  }

  async function handleAddQuestion(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);

    try {
      const validOptions = options.filter((o) => o.text.trim().length > 0);
      const res = await fetch("/api/admin/questions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          examType,
          topic,
          difficulty,
          questionType,
          questionText,
          codeSnippet: codeSnippet.trim() || null,
          options: validOptions,
          correctAnswers,
          explanation,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback({ type: "err", msg: json.error || "Error" });
      } else {
        setFeedback({ type: "ok", msg: labels.addSuccess });
        setQuestionText("");
        setCodeSnippet("");
        setExplanation("");
        setOptions([
          { id: "A", text: "" },
          { id: "B", text: "" },
          { id: "C", text: "" },
          { id: "D", text: "" },
        ]);
        setCorrectAnswers(["A"]);
        await loadOverview();
      }
    } catch {
      setFeedback({ type: "err", msg: "Network error" });
    } finally {
      setSaving(false);
    }
  }

  async function toggleQuestionActive(id: string, current: boolean) {
    await fetch(`/api/admin/questions/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !current }),
    });
    await loadOverview();
  }

  async function deleteQuestion(id: string) {
    await fetch(`/api/admin/questions/${id}`, { method: "DELETE" });
    await loadOverview();
  }

  async function handleLogout() {
    await fetch("/api/auth/admin-logout", { method: "POST" });
    window.location.href = "/";
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0B0F19]">
        <Navbar />
        <div className="flex h-72 items-center justify-center text-gray-400">
          <Loader2 className="h-6 w-6 animate-spin mr-2" />
          Loading...
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen bg-[#0B0F19]">
        <Navbar />
        <main className="mx-auto max-w-2xl px-4 py-16">
          <div className="rounded-2xl border border-white/10 bg-[#111827] p-8 space-y-5 shadow-2xl">
            <div className="flex items-center gap-3 text-amber-400">
              <AlertTriangle className="h-7 w-7 shrink-0" />
              <h1 className="text-xl font-bold text-white">
                {!authInfo.oauthConfigured ? labels.setupTitle : labels.deniedTitle}
              </h1>
            </div>

            {!authInfo.oauthConfigured ? (
              <div className="space-y-3 text-sm text-gray-300">
                <p>{labels.setupDesc}</p>
                <div className="rounded-xl bg-[#0B0F19] p-4 font-mono text-xs text-emerald-300 space-y-1 border border-white/10">
                  <div>ADMIN_EMAIL={authInfo.allowedEmail}</div>
                  <div>GOOGLE_CLIENT_ID=...</div>
                  <div>GOOGLE_CLIENT_SECRET=...</div>
                </div>
                <p className="text-xs text-gray-400">
                  Authorized Redirect URI:{" "}
                  <code className="text-[#60A5FA]">
                    https://pcep-pcap.vercel.app/api/auth/google/callback
                  </code>
                </p>
              </div>
            ) : (
              <div className="space-y-4 text-sm text-gray-300">
                <p>
                  {labels.deniedDesc}{" "}
                  <strong className="text-white">{authInfo.allowedEmail}</strong>
                  {authInfo.deniedEmail ? ` (${authInfo.deniedEmail})` : ""}
                </p>
                <a
                  href="/api/auth/google"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#3776AB] px-5 py-2.5 text-sm font-semibold text-white hover:brightness-110"
                >
                  <ShieldCheck className="h-4 w-4" />
                  {labels.retryGoogle}
                </a>
              </div>
            )}
          </div>
        </main>
      </div>
    );
  }

  const filteredQuestions =
    qFilter === "ALL"
      ? data.questions
      : data.questions.filter((q) => q.examType === qFilter);

  return (
    <div className="min-h-screen bg-[#0B0F19]">
      <Navbar />
      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-300 mb-2">
              <ShieldCheck className="h-3.5 w-3.5" />
              {data.adminEmail}
            </div>
            <h1 className="text-2xl font-bold text-white">{labels.title}</h1>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={loadOverview}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-[#111827] px-3.5 py-2 text-xs font-semibold text-gray-200 hover:bg-white/5"
            >
              <RefreshCw className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2 text-xs font-semibold text-red-300 hover:bg-red-500/20"
            >
              <LogOut className="h-3.5 w-3.5" />
              {labels.logout}
            </button>
          </div>
        </div>

        {!data.dbConnected && (
          <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-200 flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 shrink-0 text-amber-400 mt-0.5" />
            <div>
              <p className="font-bold">{labels.noDbTitle}</p>
              <p className="text-xs text-amber-200/80 mt-1">{labels.noDbDesc}</p>
            </div>
          </div>
        )}

        {/* KPI Cards */}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <div className="rounded-2xl border border-white/10 bg-[#111827] p-5">
            <div className="flex items-center justify-between text-xs text-gray-400">
              <span>{labels.visitors}</span>
              <Users className="h-4 w-4 text-[#60A5FA]" />
            </div>
            <p className="mt-2 text-2xl font-bold text-white">{data.stats.totalVisitors}</p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-[#111827] p-5">
            <div className="flex items-center justify-between text-xs text-gray-400">
              <span>{labels.attempts}</span>
              <ClipboardCheck className="h-4 w-4 text-emerald-400" />
            </div>
            <p className="mt-2 text-2xl font-bold text-white">
              {data.stats.totalAttempts}{" "}
              <span className="text-xs font-normal text-gray-400">
                ({data.stats.completedCount} done)
              </span>
            </p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-[#111827] p-5">
            <div className="flex items-center justify-between text-xs text-gray-400">
              <span>{labels.avgPass}</span>
              <TrendingUp className="h-4 w-4 text-[#FFD43B]" />
            </div>
            <p className="mt-2 text-2xl font-bold text-white">
              {data.stats.avgScore}%{" "}
              <span className="text-xs font-normal text-emerald-400">
                ({data.stats.passRate}% pass)
              </span>
            </p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-[#111827] p-5">
            <div className="flex items-center justify-between text-xs text-gray-400">
              <span>{labels.bank}</span>
              <Database className="h-4 w-4 text-purple-400" />
            </div>
            <p className="mt-2 text-2xl font-bold text-white">
              {data.stats.pcepQuestions + data.stats.pcapQuestions}{" "}
              <span className="text-xs font-normal text-gray-400">
                ({data.stats.pcepQuestions} / {data.stats.pcapQuestions})
              </span>
            </p>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-white/10 pb-3">
          <button
            onClick={() => setTab("attempts")}
            className={`rounded-xl px-4 py-2 text-xs font-bold transition-colors ${
              tab === "attempts"
                ? "bg-[#3776AB] text-white"
                : "bg-[#111827] text-gray-400 hover:text-white"
            }`}
          >
            {labels.tabAttempts}
          </button>
          <button
            onClick={() => setTab("add")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition-colors ${
              tab === "add"
                ? "bg-[#3776AB] text-white"
                : "bg-[#111827] text-gray-400 hover:text-white"
            }`}
          >
            <PlusCircle className="h-3.5 w-3.5" />
            {labels.tabAdd}
          </button>
          <button
            onClick={() => setTab("questions")}
            className={`rounded-xl px-4 py-2 text-xs font-bold transition-colors ${
              tab === "questions"
                ? "bg-[#3776AB] text-white"
                : "bg-[#111827] text-gray-400 hover:text-white"
            }`}
          >
            {labels.tabQuestions} ({data.questions.length})
          </button>
        </div>

        {/* Tab 1: Attempts */}
        {tab === "attempts" && (
          <div className="rounded-2xl border border-white/10 bg-[#111827] overflow-hidden">
            {data.recentSessions.length === 0 ? (
              <p className="p-10 text-center text-sm text-gray-400">{labels.noAttempts}</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-white/10 bg-[#0B0F19] text-gray-400 uppercase">
                    <tr>
                      <th className="px-4 py-3">Visitor</th>
                      <th className="px-4 py-3">Exam</th>
                      <th className="px-4 py-3">Score</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Time</th>
                      <th className="px-4 py-3">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.06] text-gray-200">
                    {data.recentSessions.map((s) => {
                      const threshold = data.passThresholds[s.examType] ?? 70;
                      const passed = s.status !== "IN_PROGRESS" && s.percentage >= threshold;
                      return (
                        <tr key={s.id} className="hover:bg-white/[0.02]">
                          <td className="px-4 py-3 font-mono text-gray-400">
                            #{s.userId.slice(-6)}
                          </td>
                          <td className="px-4 py-3 font-bold text-[#60A5FA]">{s.examType}</td>
                          <td className="px-4 py-3 font-mono">
                            {s.score}/{s.totalQuestions} ({Math.round(s.percentage)}%)
                          </td>
                          <td className="px-4 py-3">
                            {s.status === "IN_PROGRESS" ? (
                              <span className="rounded bg-amber-500/15 px-2 py-0.5 text-amber-300">
                                IN PROGRESS
                              </span>
                            ) : passed ? (
                              <span className="inline-flex items-center gap-1 rounded bg-emerald-500/15 px-2 py-0.5 text-emerald-300">
                                <CheckCircle2 className="h-3 w-3" /> PASS
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 rounded bg-red-500/15 px-2 py-0.5 text-red-300">
                                <XCircle className="h-3 w-3" /> FAIL
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3 font-mono text-gray-400">
                            {formatSeconds(s.timeSpent)}
                          </td>
                          <td className="px-4 py-3 text-gray-400">
                            {formatDateTime(s.startedAt)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Tab 2: Add Question */}
        {tab === "add" && (
          <form
            onSubmit={handleAddQuestion}
            className="rounded-2xl border border-white/10 bg-[#111827] p-6 space-y-5"
          >
            {feedback && (
              <div
                className={`rounded-xl border px-4 py-3 text-sm ${
                  feedback.type === "ok"
                    ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                    : "border-red-500/40 bg-red-500/10 text-red-300"
                }`}
              >
                {feedback.msg}
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
              <div>
                <label className="block text-xs text-gray-400 mb-1">Exam</label>
                <select
                  value={examType}
                  onChange={(e) => {
                    const next = e.target.value as "PCEP" | "PCAP";
                    setExamType(next);
                    setTopic(DEFAULT_TOPICS[next][0]);
                  }}
                  className="w-full rounded-xl border border-white/10 bg-[#0B0F19] px-3 py-2 text-sm text-white"
                >
                  <option value="PCEP">PCEP</option>
                  <option value="PCAP">PCAP</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-gray-400 mb-1">Topic</label>
                <select
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-[#0B0F19] px-3 py-2 text-sm text-white"
                >
                  {DEFAULT_TOPICS[examType].map((tp) => (
                    <option key={tp} value={tp}>
                      {tp}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs text-gray-400 mb-1">Difficulty</label>
                <select
                  value={difficulty}
                  onChange={(e) =>
                    setDifficulty(e.target.value as "Easy" | "Medium" | "Hard")
                  }
                  className="w-full rounded-xl border border-white/10 bg-[#0B0F19] px-3 py-2 text-sm text-white"
                >
                  <option value="Easy">Easy</option>
                  <option value="Medium">Medium</option>
                  <option value="Hard">Hard</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-gray-400 mb-1">Type</label>
                <select
                  value={questionType}
                  onChange={(e) =>
                    setQuestionType(e.target.value as typeof questionType)
                  }
                  className="w-full rounded-xl border border-white/10 bg-[#0B0F19] px-3 py-2 text-sm text-white"
                >
                  <option value="single_choice">Single Choice</option>
                  <option value="multiple_choice">Multiple Choice</option>
                  <option value="code_output">Code Output</option>
                  <option value="true_false">True / False</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs text-gray-400 mb-1">Question Text</label>
              <textarea
                required
                rows={3}
                value={questionText}
                onChange={(e) => setQuestionText(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#0B0F19] px-3 py-2 text-sm text-white"
                placeholder="What is the output of the following code?"
              />
            </div>

            <div>
              <label className="block text-xs text-gray-400 mb-1">
                Python Code Snippet (Optional)
              </label>
              <textarea
                rows={3}
                value={codeSnippet}
                onChange={(e) => setCodeSnippet(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#0B0F19] px-3 py-2 font-mono text-xs text-emerald-300"
                placeholder="x = [1, 2, 3]&#10;print(x[::-1])"
              />
            </div>

            <div className="space-y-2">
              <label className="block text-xs text-gray-400">
                Options (check the correct answer)
              </label>
              {options.map((opt, idx) => (
                <div key={opt.id} className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={correctAnswers.includes(opt.id)}
                    onChange={() => toggleCorrect(opt.id)}
                    className="h-4 w-4 accent-emerald-500"
                  />
                  <span className="w-6 font-mono text-xs font-bold text-gray-400">
                    {opt.id}.
                  </span>
                  <input
                    type="text"
                    required={idx < 2}
                    value={opt.text}
                    onChange={(e) => {
                      const next = [...options];
                      next[idx] = { ...opt, text: e.target.value };
                      setOptions(next);
                    }}
                    className="flex-1 rounded-xl border border-white/10 bg-[#0B0F19] px-3 py-2 text-sm text-white"
                    placeholder={`Option ${opt.id}`}
                  />
                </div>
              ))}
            </div>

            <div>
              <label className="block text-xs text-gray-400 mb-1">Explanation</label>
              <textarea
                required
                rows={3}
                value={explanation}
                onChange={(e) => setExplanation(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#0B0F19] px-3 py-2 text-sm text-white"
                placeholder="Explain why the correct answer works..."
              />
            </div>

            <button
              type="submit"
              disabled={saving || !data.dbConnected}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#3776AB] to-[#2B5D88] px-6 py-3 text-sm font-bold text-white disabled:opacity-50"
            >
              <PlusCircle className="h-4 w-4" />
              {saving ? "..." : labels.saveQuestion}
            </button>
          </form>
        )}

        {/* Tab 3: Question Bank */}
        {tab === "questions" && (
          <div className="space-y-4">
            <div className="flex gap-2">
              {(["ALL", "PCEP", "PCAP"] as const).map((f) => (
                <button
                  key={f}
                  onClick={() => setQFilter(f)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                    qFilter === f
                      ? "bg-[#3776AB] text-white"
                      : "bg-[#111827] text-gray-400"
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>

            <div className="space-y-3">
              {filteredQuestions.map((q) => (
                <div
                  key={q.id}
                  className="rounded-xl border border-white/10 bg-[#111827] p-4 flex items-start justify-between gap-4"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-bold text-[#60A5FA]">{q.examType}</span>
                      <span className="text-gray-400">• {q.topic}</span>
                      <span className="text-gray-500">• {q.difficulty}</span>
                      {!q.isActive && (
                        <span className="rounded bg-red-500/15 px-2 py-0.5 text-red-300">
                          Disabled
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-white">{q.questionText}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => toggleQuestionActive(q.id, q.isActive)}
                      className="rounded-lg border border-white/10 p-2 text-gray-300 hover:bg-white/5"
                      title="Toggle Active"
                    >
                      <Power className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => deleteQuestion(q.id)}
                      className="rounded-lg border border-red-500/20 p-2 text-red-400 hover:bg-red-500/10"
                      title="Delete"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
