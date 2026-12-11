import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getExamActor } from "@/lib/auth";
import {
  getDefaultConfig,
  getStaticQuestions,
  getStaticTopicCounts,
} from "@/lib/static-bank";

export async function GET(
  _req: Request,
  { params }: { params: { type: string } }
) {
  const rawType = params.type?.toUpperCase();
  if (rawType !== "PCEP" && rawType !== "PCAP") {
    return NextResponse.json({ error: "Invalid exam type." }, { status: 400 });
  }
  const examType = rawType as "PCEP" | "PCAP";

  try {
    const [config, activeQuestions, user] = await Promise.all([
      prisma.examConfiguration.findUnique({ where: { examType } }),
      prisma.question.findMany({
        where: { examType, isActive: true },
        select: { topic: true, difficulty: true },
      }),
      getExamActor(false),
    ]);

    if (activeQuestions.length === 0) {
      const staticQuestions = getStaticQuestions(examType);
      return NextResponse.json({
        storageMode: "local",
        examType,
        config: config ?? getDefaultConfig(examType),
        availableQuestions: staticQuestions.length,
        topicCounts: getStaticTopicCounts(examType),
        activeSession: null,
        recentSessions: [],
      });
    }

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
      config: config ?? getDefaultConfig(examType),
      availableQuestions: activeQuestions.length,
      topicCounts,
      activeSession,
      recentSessions,
    });
  } catch {
    const staticQuestions = getStaticQuestions(examType);
    return NextResponse.json({
      storageMode: "local",
      examType,
      config: getDefaultConfig(examType),
      availableQuestions: staticQuestions.length,
      topicCounts: getStaticTopicCounts(examType),
      activeSession: null,
      recentSessions: [],
    });
  }
}
