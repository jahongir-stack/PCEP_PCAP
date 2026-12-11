import { prisma } from "./prisma";
import { gradeQuestion } from "./randomizer";

export async function finalizeExamSession(params: {
  sessionId: string;
  status: "COMPLETED" | "TERMINATED" | "TIMED_OUT";
  terminationReason?: string | null;
}) {
  const { sessionId, status, terminationReason = null } = params;

  return prisma.$transaction(async (tx: any) => {
    const session = await tx.examSession.findUnique({
      where: { id: sessionId },
    });

    if (!session) {
      throw new Error("SESSION_NOT_FOUND");
    }

    if (session.status !== "IN_PROGRESS") {
      return session;
    }

    const questionIds: string[] = Array.isArray(session.selectedQuestionIds)
      ? (session.selectedQuestionIds as string[])
      : [];
    const userAnswers: Record<string, string[]> =
      (session.userAnswers as Record<string, string[]>) || {};

    const questions = await tx.question.findMany({
      where: { id: { in: questionIds } },
    });

    const questionMap = new Map<string, any>(questions.map((q: any) => [q.id, q]));

    let correctCount = 0;
    const answerRecords: Array<{
      examSessionId: string;
      questionId: string;
      selectedAnswers: string[];
      correctAnswers: string[];
      isCorrect: boolean;
      explanation: string;
    }> = [];

    for (const qId of questionIds) {
      const q = questionMap.get(qId);
      if (!q) continue;

      const selected = Array.isArray(userAnswers[qId]) ? userAnswers[qId] : [];
      const correct = Array.isArray(q.correctAnswers)
        ? (q.correctAnswers as string[])
        : [];
      const isCorrect = gradeQuestion(q.questionType, selected, correct);
      if (isCorrect) correctCount += 1;

      answerRecords.push({
        examSessionId: session.id,
        questionId: q.id,
        selectedAnswers: selected,
        correctAnswers: correct,
        isCorrect,
        explanation: q.explanation,
      });
    }

    const totalQuestions = questionIds.length;
    const percentage =
      totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 1000) / 10 : 0;

    const now = new Date();
    const maxDurationSec = Math.max(
      0,
      Math.floor((session.expiresAt.getTime() - session.startedAt.getTime()) / 1000)
    );
    const rawElapsedSec = Math.max(
      0,
      Math.floor((now.getTime() - session.startedAt.getTime()) / 1000)
    );
    const timeSpent = Math.min(rawElapsedSec, maxDurationSec);

    if (answerRecords.length > 0) {
      await tx.examAnswer.createMany({
        data: answerRecords,
        skipDuplicates: true,
      });
    }

    const updated = await tx.examSession.update({
      where: { id: session.id },
      data: {
        submittedAt: now,
        timeSpent,
        score: correctCount,
        totalQuestions,
        percentage,
        status,
        terminationReason,
      },
    });

    return updated;
  });
}
