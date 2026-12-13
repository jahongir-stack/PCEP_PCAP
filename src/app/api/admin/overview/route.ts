import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  getAdminSession,
  getAllowedAdminEmail,
  isGoogleOAuthConfigured,
} from "@/lib/admin-auth";
import { getStaticQuestions } from "@/lib/static-bank";

export const dynamic = "force-dynamic";

export async function GET() {
  const admin = await getAdminSession();
  if (!admin) {
    return NextResponse.json(
      {
        authenticated: false,
        oauthConfigured: isGoogleOAuthConfigured(),
        allowedEmail: getAllowedAdminEmail(),
      },
      { status: 401 }
    );
  }

  try {
    const [
      totalVisitors,
      totalAttempts,
      completedSessions,
      recentSessions,
      questions,
      configs,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.examSession.count(),
      prisma.examSession.findMany({
        where: { status: { not: "IN_PROGRESS" } },
        select: { examType: true, percentage: true },
      }),
      prisma.examSession.findMany({
        orderBy: { startedAt: "desc" },
        take: 50,
        select: {
          id: true,
          userId: true,
          examType: true,
          score: true,
          totalQuestions: true,
          percentage: true,
          status: true,
          timeSpent: true,
          violationCount: true,
          startedAt: true,
          submittedAt: true,
        },
      }),
      prisma.question.findMany({
        orderBy: [{ createdAt: "desc" }],
        select: {
          id: true,
          examType: true,
          topic: true,
          difficulty: true,
          questionType: true,
          questionText: true,
          codeSnippet: true,
          options: true,
          correctAnswers: true,
          explanation: true,
          isActive: true,
          createdAt: true,
        },
      }),
      prisma.examConfiguration.findMany(),
    ]);

    const passThresholds: Record<string, number> = { PCEP: 70, PCAP: 70 };
    for (const c of configs) {
      passThresholds[c.examType] = c.passingScore;
    }

    const completedCount = completedSessions.length;
    const passedCount = completedSessions.filter(
      (s: { examType: string; percentage: number }) => s.percentage >= (passThresholds[s.examType] ?? 70)
    ).length;
    const avgScore =
      completedCount > 0
        ? Math.round(
            completedSessions.reduce((acc: number, s: { percentage: number }) => acc + s.percentage, 0) / completedCount
          )
        : 0;
    const passRate =
      completedCount > 0 ? Math.round((passedCount / completedCount) * 100) : 0;

    return NextResponse.json({
      authenticated: true,
      adminEmail: admin.email,
      dbConnected: true,
      stats: {
        totalVisitors,
        totalAttempts,
        completedCount,
        passedCount,
        passRate,
        avgScore,
        pcepQuestions: questions.filter((q: { examType: string; isActive: boolean }) => q.examType === "PCEP" && q.isActive).length,
        pcapQuestions: questions.filter((q: { examType: string; isActive: boolean }) => q.examType === "PCAP" && q.isActive).length,
      },
      passThresholds,
      recentSessions,
      questions,
    });
  } catch {
    return NextResponse.json({
      authenticated: true,
      adminEmail: admin.email,
      dbConnected: false,
      stats: {
        totalVisitors: 0,
        totalAttempts: 0,
        completedCount: 0,
        passedCount: 0,
        passRate: 0,
        avgScore: 0,
        pcepQuestions: getStaticQuestions("PCEP").length,
        pcapQuestions: getStaticQuestions("PCAP").length,
      },
      passThresholds: { PCEP: 70, PCAP: 70 },
      recentSessions: [],
      questions: [],
    });
  }
}
