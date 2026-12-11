import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getExamActor } from "@/lib/auth";
import type { QuestionOption } from "@/lib/randomizer";

export async function GET(
  _req: Request,
  { params }: { params: { sessionId: string } }
) {
  try {
    const user = await getExamActor(false);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const session = await prisma.examSession.findUnique({
      where: { id: params.sessionId },
      include: {
        monitoringEvents: {
          orderBy: { timestamp: "asc" },
        },
        examAnswers: {
          include: {
            question: true,
          },
        },
      },
    });

    if (!session) {
      return NextResponse.json({ error: "Exam session not found." }, { status: 404 });
    }

    if (session.userId !== user.id && user.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    if (session.status === "IN_PROGRESS") {
      return NextResponse.json(
        { error: "Results are not available until the exam is submitted." },
        { status: 403 }
      );
    }

    const [config, settings] = await Promise.all([
      prisma.examConfiguration.findUnique({ where: { examType: session.examType } }),
      prisma.siteSetting.findUnique({ where: { id: "global" } }),
    ]);

    const passingScore = config?.passingScore ?? 70;
    const showExplanations = config?.showExplanationsAfterSubmit ?? true;
    const allowReview =
      (settings?.examReviewEnabled ?? true) && (config?.allowQuestionReview ?? true);

    const questionIds = Array.isArray(session.selectedQuestionIds)
      ? (session.selectedQuestionIds as string[])
      : [];
    const shuffledOptions =
      (session.shuffledOptions as Record<string, string[]>) || {};

    const answerMap = new Map<string, any>(
      session.examAnswers.map((a: any) => [a.questionId, a])
    );

    let correctCount = 0;
    let incorrectCount = 0;
    let unansweredCount = 0;
    const topicStats: Record<string, { total: number; correct: number }> = {};

    const detailedQuestions = questionIds
      .map((qId, idx) => {
        const ans = answerMap.get(qId);
        if (!ans || !ans.question) return null;

        const q = ans.question;
        const selected = Array.isArray(ans.selectedAnswers)
          ? (ans.selectedAnswers as string[])
          : [];
        const correct = Array.isArray(ans.correctAnswers)
          ? (ans.correctAnswers as string[])
          : [];

        let resultState: "CORRECT" | "INCORRECT" | "UNANSWERED" = "UNANSWERED";
        if (selected.length === 0) {
          unansweredCount += 1;
          resultState = "UNANSWERED";
        } else if (ans.isCorrect) {
          correctCount += 1;
          resultState = "CORRECT";
        } else {
          incorrectCount += 1;
          resultState = "INCORRECT";
        }

        if (!topicStats[q.topic]) {
          topicStats[q.topic] = { total: 0, correct: 0 };
        }
        topicStats[q.topic].total += 1;
        if (ans.isCorrect) topicStats[q.topic].correct += 1;

        const origOptions = Array.isArray(q.options)
          ? (q.options as QuestionOption[])
          : [];
        const optOrder = shuffledOptions[qId];
        let orderedOpts = origOptions;
        if (Array.isArray(optOrder) && optOrder.length > 0) {
          const optMap = new Map(origOptions.map((o) => [o.id, o]));
          orderedOpts = optOrder
            .map((oid) => optMap.get(oid))
            .filter((o): o is QuestionOption => Boolean(o));
        }

        return {
          number: idx + 1,
          questionId: q.id,
          topic: q.topic,
          difficulty: q.difficulty,
          questionType: q.questionType,
          questionText: q.questionText,
          codeSnippet: q.codeSnippet,
          options: orderedOpts,
          selectedAnswers: selected,
          correctAnswers: allowReview ? correct : [],
          result: resultState,
          explanation: showExplanations && allowReview ? ans.explanation : null,
        };
      })
      .filter(Boolean);

    const passed = session.percentage >= passingScore;

    const topicBreakdown = Object.entries(topicStats).map(([topic, data]) => ({
      topic,
      total: data.total,
      correct: data.correct,
      percentage: data.total > 0 ? Math.round((data.correct / data.total) * 100) : 0,
    }));

    return NextResponse.json({
      result: {
        sessionId: session.id,
        examType: session.examType,
        status: session.status,
        terminationReason: session.terminationReason,
        startedAt: session.startedAt,
        submittedAt: session.submittedAt,
        timeSpent: session.timeSpent,
        totalQuestions: session.totalQuestions,
        correctCount,
        incorrectCount,
        unansweredCount,
        score: session.score,
        percentage: session.percentage,
        passingScore,
        passed,
        violationCount: session.violationCount,
        allowReview,
        showExplanations,
      },
      topicBreakdown,
      monitoringEvents: session.monitoringEvents,
      questions: allowReview ? detailedQuestions : [],
    });
  } catch (error) {
    console.error("Get results error:", error);
    return NextResponse.json({ error: "Failed to load exam results." }, { status: 500 });
  }
}
