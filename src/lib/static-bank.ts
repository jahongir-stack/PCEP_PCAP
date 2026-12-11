import pcepData from "../../prisma/data/pcep-questions.json";
import pcapData from "../../prisma/data/pcap-questions.json";

export interface StaticQuestionRaw {
  exam: string;
  topic: string;
  difficulty: string;
  type:
    | "single_choice"
    | "multiple_choice"
    | "true_false"
    | "code_output"
    | "fill_in_blank"
    | "matching";
  question: string;
  code: string | null;
  options: Array<{ id: string; text: string; matchTarget?: string }>;
  correct_answers: string[];
  explanation: string;
}

export interface StaticQuestion extends StaticQuestionRaw {
  id: string;
  examType: "PCEP" | "PCAP";
}

function normalizeBank(raw: StaticQuestionRaw[], examType: "PCEP" | "PCAP"): StaticQuestion[] {
  return raw.map((q, idx) => ({
    ...q,
    id: `${examType.toLowerCase()}_${idx + 1}`,
    examType,
  }));
}

export function getStaticQuestions(examType: "PCEP" | "PCAP"): StaticQuestion[] {
  if (examType === "PCAP") {
    return normalizeBank(pcapData as StaticQuestionRaw[], "PCAP");
  }
  return normalizeBank(pcepData as StaticQuestionRaw[], "PCEP");
}

export function getStaticTopicCounts(examType: "PCEP" | "PCAP"): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const q of getStaticQuestions(examType)) {
    counts[q.topic] = (counts[q.topic] || 0) + 1;
  }
  return counts;
}

export function getDefaultConfig(examType: "PCEP" | "PCAP") {
  return {
    examType,
    questionCount: examType === "PCEP" ? 30 : 40,
    durationMinutes: examType === "PCEP" ? 40 : 65,
    passingScore: 70,
    violationLimit: 3,
    allowedFullscreenExits: 2,
    allowedTabSwitches: 2,
    autoSubmitOnViolation: true,
    allowQuestionReview: true,
    showExplanationsAfterSubmit: true,
    randomizeQuestions: true,
    randomizeOptions: true,
  };
}

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function createStaticSessionBundle(
  examType: "PCEP" | "PCAP",
  topicFilter?: string[]
) {
  const cfg = getDefaultConfig(examType);
  let pool = getStaticQuestions(examType);
  if (topicFilter && topicFilter.length > 0) {
    const filtered = pool.filter((q) => topicFilter.includes(q.topic));
    if (filtered.length > 0) {
      pool = filtered;
    }
  }

  const picked = shuffleArray(pool).slice(0, Math.min(cfg.questionCount, pool.length));
  const now = Date.now();
  const expiresAt = new Date(now + cfg.durationMinutes * 60 * 1000).toISOString();

  const questions = picked.map((q, index) => ({
    index,
    id: q.id,
    examType: q.examType,
    topic: q.topic,
    difficulty: q.difficulty,
    questionType: q.type,
    questionText: q.question,
    codeSnippet: q.code ?? null,
    options:
      cfg.randomizeOptions && q.type !== "true_false"
        ? shuffleArray(q.options)
        : q.options,
    correctAnswers: q.correct_answers,
    explanation: q.explanation,
  }));

  return {
    sessionId: `local_${examType.toLowerCase()}_${now}`,
    examType,
    config: cfg,
    startedAt: new Date(now).toISOString(),
    expiresAt,
    questions,
  };
}
