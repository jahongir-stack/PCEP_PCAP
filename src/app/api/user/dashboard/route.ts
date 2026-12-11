import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getExamActor } from "@/lib/auth";

export async function GET() {
  try {
    const user = await getExamActor(false);
    if (!user) {
      return NextResponse.json({
        stats: { totalCompleted: 0, bestScore: 0, averageScore: 0, passRate: 0 },
        topicWeaknesses: [],
        topicPerformance: [],
        progressSeries: [],
        recentActivity: [],
      });
    }

    const [sessions, configs] = await Promise.all([
      prisma.examSession.findMany({
        where: { userId: user.id, status: { not: "IN_PROGRESS" } },
        orderBy: { startedAt: "desc" },
        include: {
          examAnswers: {
            include: {
              question: { select: { topic: true } },
            },
          },
        },
      }),
      prisma.examConfiguration.findMany(),
    ]);

    const configMap = new Map<string, number>(
      configs.map((c: any) => [c.examType, c.passingScore])
    );

    const totalCompleted = sessions.length;
    let bestScore = 0;
    let sumPercentages = 0;
    let passedCount = 0;

    const topicAgg: Record<string, { total: number; correct: number }> = {};

    const recentActivity = sessions.slice(0, 10).map((s: any) => {
      const passingScore = configMap.get(s.examType) ?? 70;
      const passed = s.percentage >= passingScore;
      return {
        id: s.id,
        examType: s.examType,
        score: s.score,
        totalQuestions: s.totalQuestions,
        percentage: s.percentage,
        passed,
        status: s.status,
        timeSpent: s.timeSpent,
        startedAt: s.startedAt,
        submittedAt: s.submittedAt,
      };
    });

    for (const s of sessions) {
      if (s.percentage > bestScore) bestScore = s.percentage;
      sumPercentages += s.percentage;
      const passingScore = configMap.get(s.examType) ?? 70;
      if (s.percentage >= passingScore) passedCount += 1;

      for (const ans of s.examAnswers) {
        const topic = ans.question?.topic || "General";
        if (!topicAgg[topic]) topicAgg[topic] = { total: 0, correct: 0 };
        topicAgg[topic].total += 1;
        if (ans.isCorrect) topicAgg[topic].correct += 1;
      }
    }

    const averageScore =
      totalCompleted > 0 ? Math.round((sumPercentages / totalCompleted) * 10) / 10 : 0;
    const passRate =
      totalCompleted > 0 ? Math.round((passedCount / totalCompleted) * 1000) / 10 : 0;

    const topicPerformance = Object.entries(topicAgg)
      .map(([topic, data]) => ({
        topic,
        total: data.total,
        correct: data.correct,
        percentage: data.total > 0 ? Math.round((data.correct / data.total) * 100) : 0,
      }))
      .sort((a, b) => a.percentage - b.percentage);

    const progressSeries = [...sessions]
      .slice(0, 12)
      .reverse()
      .map((s: any, idx: number) => ({
        label: `#${idx + 1} ${s.examType}`,
        percentage: s.percentage,
        examType: s.examType,
      }));

    return NextResponse.json({
      stats: {
        totalCompleted,
        bestScore,
        averageScore,
        passRate,
      },
      topicWeaknesses: topicPerformance.slice(0, 5),
      topicPerformance,
      progressSeries,
      recentActivity,
    });
  } catch (error) {
    console.error("User dashboard error:", error);
    return NextResponse.json({ storageMode: "local", stats: { totalCompleted: 0, passedCount: 0, passRate: 0, bestScore: 0, averageScore: 0 }, recentSessions: [] });
  }
}
