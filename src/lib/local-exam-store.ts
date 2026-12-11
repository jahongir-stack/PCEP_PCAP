"use client";

export interface LocalQuestion {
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
  correctAnswers: string[];
  explanation: string;
}

export interface LocalMonitoringEvent {
  id: string;
  eventType: string;
  timestamp: string;
  details: string | null;
}

export interface LocalExamSession {
  id: string;
  examType: "PCEP" | "PCAP";
  status: "IN_PROGRESS" | "SUBMITTED" | "TERMINATED" | "EXPIRED";
  terminationReason: string | null;
  startedAt: string;
  expiresAt: string;
  submittedAt: string | null;
  timeSpent: number;
  passingScore: number;
  violationLimit: number;
  violationCount: number;
  userAnswers: Record<string, string[]>;
  flaggedQuestionIds: string[];
  questions: LocalQuestion[];
  monitoringEvents: LocalMonitoringEvent[];
  score: number | null;
  totalQuestions: number;
  percentage: number | null;
  passed: boolean | null;
}

const STORAGE_KEY = "pycert_local_sessions_v1";

function readStore(): Record<string, LocalExamSession> {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Record<string, LocalExamSession>) : {};
  } catch {
    return {};
  }
}

function writeStore(store: Record<string, LocalExamSession>) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Ignore quota errors
  }
}

export function isLocalSessionId(sessionId: string): boolean {
  return sessionId.startsWith("local_");
}

export function saveNewLocalSession(bundle: {
  sessionId: string;
  examType: "PCEP" | "PCAP";
  config: { passingScore: number; violationLimit: number };
  startedAt: string;
  expiresAt: string;
  questions: LocalQuestion[];
}): LocalExamSession {
  const session: LocalExamSession = {
    id: bundle.sessionId,
    examType: bundle.examType,
    status: "IN_PROGRESS",
    terminationReason: null,
    startedAt: bundle.startedAt,
    expiresAt: bundle.expiresAt,
    submittedAt: null,
    timeSpent: 0,
    passingScore: bundle.config.passingScore ?? 70,
    violationLimit: bundle.config.violationLimit ?? 3,
    violationCount: 0,
    userAnswers: {},
    flaggedQuestionIds: [],
    questions: bundle.questions,
    monitoringEvents: [],
    score: null,
    totalQuestions: bundle.questions.length,
    percentage: null,
    passed: null,
  };
  const store = readStore();
  store[session.id] = session;
  writeStore(store);
  return session;
}

export function getLocalSession(sessionId: string): LocalExamSession | null {
  const store = readStore();
  return store[sessionId] ?? null;
}

export function updateLocalSessionAnswers(
  sessionId: string,
  userAnswers: Record<string, string[]>,
  flaggedQuestionIds: string[]
): LocalExamSession | null {
  const store = readStore();
  const s = store[sessionId];
  if (!s || s.status !== "IN_PROGRESS") return s ?? null;
  s.userAnswers = userAnswers;
  s.flaggedQuestionIds = flaggedQuestionIds;
  store[sessionId] = s;
  writeStore(store);
  return s;
}

export function recordLocalViolation(
  sessionId: string,
  eventType: string,
  details?: string
): { violationCount: number; violationLimit: number; terminated: boolean; reason?: string } {
  const store = readStore();
  const s = store[sessionId];
  if (!s) {
    return { violationCount: 0, violationLimit: 3, terminated: false };
  }
  s.monitoringEvents.push({
    id: `evt_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    eventType,
    timestamp: new Date().toISOString(),
    details: details ?? null,
  });

  if (eventType !== "FULLSCREEN_ENTER") {
    s.violationCount += 1;
  }

  let terminated = false;
  let reason: string | undefined;
  if (s.violationCount >= s.violationLimit && s.status === "IN_PROGRESS") {
    terminated = true;
    reason = `Exam auto-submitted after reaching ${s.violationLimit} integrity violations.`;
    store[sessionId] = s;
    writeStore(store);
    submitLocalSession(sessionId, s.userAnswers, s.flaggedQuestionIds, reason);
    return {
      violationCount: s.violationCount,
      violationLimit: s.violationLimit,
      terminated,
      reason,
    };
  }

  store[sessionId] = s;
  writeStore(store);
  return {
    violationCount: s.violationCount,
    violationLimit: s.violationLimit,
    terminated,
  };
}

function isAnswerCorrect(selected: string[], correct: string[]): boolean {
  if (selected.length === 0 || selected.length !== correct.length) return false;
  const a = [...selected].sort();
  const b = [...correct].sort();
  return a.every((v, i) => v === b[i]);
}

export function submitLocalSession(
  sessionId: string,
  userAnswers: Record<string, string[]>,
  flaggedQuestionIds: string[],
  terminationReason?: string
): LocalExamSession | null {
  const store = readStore();
  const s = store[sessionId];
  if (!s) return null;
  if (s.status !== "IN_PROGRESS") return s;

  s.userAnswers = userAnswers;
  s.flaggedQuestionIds = flaggedQuestionIds;

  let correctCount = 0;
  for (const q of s.questions) {
    const sel = userAnswers[q.id] ?? [];
    if (isAnswerCorrect(sel, q.correctAnswers)) {
      correctCount += 1;
    }
  }

  const total = s.questions.length || 1;
  const percentage = Math.round((correctCount / total) * 100);
  const now = Date.now();
  const startedMs = new Date(s.startedAt).getTime();

  s.score = correctCount;
  s.totalQuestions = s.questions.length;
  s.percentage = percentage;
  s.passed = percentage >= s.passingScore;
  s.submittedAt = new Date(now).toISOString();
  s.timeSpent = Math.max(1, Math.round((now - startedMs) / 1000));
  s.status = terminationReason ? "TERMINATED" : "SUBMITTED";
  s.terminationReason = terminationReason ?? null;

  store[sessionId] = s;
  writeStore(store);
  return s;
}

export function getLocalResultsPayload(sessionId: string) {
  const s = getLocalSession(sessionId);
  if (!s) return null;

  let correctCount = 0;
  let incorrectCount = 0;
  let unansweredCount = 0;

  const topicMap: Record<
    string,
    { topic: string; total: number; correct: number; incorrect: number; unanswered: number }
  > = {};

  const detailedQuestions = s.questions.map((q, idx) => {
    const selected = s.userAnswers[q.id] ?? [];
    const correct = q.correctAnswers;
    let result: "CORRECT" | "INCORRECT" | "UNANSWERED" = "UNANSWERED";

    if (!topicMap[q.topic]) {
      topicMap[q.topic] = {
        topic: q.topic,
        total: 0,
        correct: 0,
        incorrect: 0,
        unanswered: 0,
      };
    }
    topicMap[q.topic].total += 1;

    if (selected.length === 0) {
      result = "UNANSWERED";
      unansweredCount += 1;
      topicMap[q.topic].unanswered += 1;
    } else if (isAnswerCorrect(selected, correct)) {
      result = "CORRECT";
      correctCount += 1;
      topicMap[q.topic].correct += 1;
    } else {
      result = "INCORRECT";
      incorrectCount += 1;
      topicMap[q.topic].incorrect += 1;
    }

    return {
      number: idx + 1,
      questionId: q.id,
      topic: q.topic,
      difficulty: q.difficulty,
      questionType: q.questionType,
      questionText: q.questionText,
      codeSnippet: q.codeSnippet,
      options: q.options,
      selectedAnswers: selected,
      correctAnswers: correct,
      result,
      explanation: q.explanation,
    };
  });

  const topicBreakdown = Object.values(topicMap).map((t) => ({
    ...t,
    percentage: t.total > 0 ? Math.round((t.correct / t.total) * 100) : 0,
    accuracy: t.total > 0 ? Math.round((t.correct / t.total) * 100) : 0,
  }));

  const total = s.questions.length || 1;
  const percentage = s.percentage ?? Math.round((correctCount / total) * 100);

  return {
    result: {
      sessionId: s.id,
      examType: s.examType,
      status: s.status,
      terminationReason: s.terminationReason,
      startedAt: s.startedAt,
      submittedAt: s.submittedAt ?? new Date().toISOString(),
      timeSpent: s.timeSpent,
      totalQuestions: s.questions.length,
      correctCount,
      incorrectCount,
      unansweredCount,
      score: s.score ?? correctCount,
      percentage,
      passingScore: s.passingScore,
      passed: s.passed ?? percentage >= s.passingScore,
      violationCount: s.violationCount,
      allowReview: true,
    },
    topicBreakdown,
    monitoringEvents: s.monitoringEvents,
    questions: detailedQuestions,
  };
}

export function listLocalSessions(): LocalExamSession[] {
  const store = readStore();
  return Object.values(store).sort(
    (a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime()
  );
}

export function getLocalHistoryItems() {
  return listLocalSessions().map((s) => ({
    id: s.id,
    examType: s.examType,
    score: s.score ?? 0,
    totalQuestions: s.totalQuestions,
    percentage: s.percentage ?? 0,
    passingScore: s.passingScore,
    passed: s.passed,
    status: s.status,
    terminationReason: s.terminationReason,
    violationCount: s.violationCount,
    timeSpent: s.timeSpent,
    startedAt: s.startedAt,
  }));
}

export function getLocalDashboardData() {
  const completed = listLocalSessions().filter((s) => s.status !== "IN_PROGRESS");
  const totalCompleted = completed.length;
  const percentages = completed.map((s) => s.percentage ?? 0);
  const bestScore = percentages.length > 0 ? Math.max(...percentages) : 0;
  const averageScore =
    percentages.length > 0
      ? Math.round(percentages.reduce((a, b) => a + b, 0) / percentages.length)
      : 0;
  const passedCount = completed.filter((s) => s.passed).length;
  const passRate = totalCompleted > 0 ? Math.round((passedCount / totalCompleted) * 100) : 0;

  const topicMap: Record<
    string,
    { topic: string; total: number; correct: number; incorrect: number; unanswered: number }
  > = {};

  for (const s of completed) {
    for (const q of s.questions) {
      if (!topicMap[q.topic]) {
        topicMap[q.topic] = { topic: q.topic, total: 0, correct: 0, incorrect: 0, unanswered: 0 };
      }
      topicMap[q.topic].total += 1;
      const sel = s.userAnswers[q.id] ?? [];
      if (sel.length === 0) {
        topicMap[q.topic].unanswered += 1;
      } else if (isAnswerCorrect(sel, q.correctAnswers)) {
        topicMap[q.topic].correct += 1;
      } else {
        topicMap[q.topic].incorrect += 1;
      }
    }
  }

  const topicPerformance = Object.values(topicMap).map((t) => ({
    ...t,
    percentage: t.total > 0 ? Math.round((t.correct / t.total) * 100) : 0,
    accuracy: t.total > 0 ? Math.round((t.correct / t.total) * 100) : 0,
  }));
  const topicWeaknesses = [...topicPerformance]
    .sort((a, b) => a.accuracy - b.accuracy)
    .slice(0, 4);

  const progressSeries = [...completed]
    .slice(0, 10)
    .reverse()
    .map((s, i) => ({
      label: `#${i + 1}`,
      percentage: s.percentage ?? 0,
      examType: s.examType,
    }));

  const recentActivity = completed.slice(0, 8).map((s) => ({
    id: s.id,
    examType: s.examType,
    score: s.score ?? 0,
    totalQuestions: s.totalQuestions,
    percentage: s.percentage ?? 0,
    passed: Boolean(s.passed),
    status: s.status,
    timeSpent: s.timeSpent,
    startedAt: s.startedAt,
  }));

  return {
    stats: { totalCompleted, bestScore, averageScore, passRate },
    topicWeaknesses,
    topicPerformance,
    progressSeries,
    recentActivity,
  };
}
