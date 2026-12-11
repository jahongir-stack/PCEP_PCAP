import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getExamActor } from "@/lib/auth";

export async function GET(
  _req: Request,
  { params }: { params: { type: string } }
) {
  try {
    const rawType = params.type?.toUpperCase();
    if (rawType !== "PCEP" && rawType !== "PCAP") {
      return NextResponse.json({ error: "Invalid exam type." }, { status: 400 });
    }
    const examType = rawType as "PCEP" | "PCAP";

    const [config, activeQuestions, user] = await Promise.all([
      prisma.examConfiguration.findUnique({ where: { examType } }),
      prisma.question.findMany({
        where: { examType, isActive: true },
        select: { topic: true, difficulty: true },
      }),
      getExamActor(false),
    ]);

    const topicCounts: Record<string, number> = {};
    for (const q of activeQuestions) {
      topicCounts[q.topic] = (topicCounts[q.topic] || 0) + 1;
    }

    let activeSession = null;
    let recentSessions: any[] = [];
    if (user) {
      activeSession = await prisma.examSession.findFirst({
        where: { userId: user.id, examType, status: "IN_PROGRESS" },
        orderBy: { startedAt: "desc" },
        select: { id: true, startedAt: true, expiresAt: true },
      });

      recentSessions = await prisma.examSession.findMany({
        where: { userId: user.id, examType, status: { not: "IN_PROGRESS" } },
        orderBy: { startedAt: "desc" },
        take: 5,
        select: {
          id: true,
          score: true,
          totalQuestions: true,
          percentage: true,
          status: true,
          timeSpent: true,
          startedAt: true,
          submittedAt: true,
        },
      });
    }

    return NextResponse.json({
      examType,
      config: config ?? {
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
      },
      availableQuestions: activeQuestions.length,
      topicCounts,
      activeSession,
      recentSessions,
    });
  } catch (error) {
    console.error("Exam config GET error:", error);
    return NextResponse.json({ error: "Failed to load exam configuration." }, { status: 500 });
  }
}
