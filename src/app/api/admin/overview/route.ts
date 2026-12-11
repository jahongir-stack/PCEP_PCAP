import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";

export async function GET() {
  try {
    await requireAdmin();

    const [
      totalUsers,
      totalPcepQuestions,
      totalPcapQuestions,
      totalCompletedExams,
      totalActiveExams,
      completedSessions,
      configs,
      recentActivity,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.question.count({ where: { examType: "PCEP" } }),
      prisma.question.count({ where: { examType: "PCAP" } }),
      prisma.examSession.count({ where: { status: { not: "IN_PROGRESS" } } }),
      prisma.examSession.count({ where: { status: "IN_PROGRESS" } }),
      prisma.examSession.findMany({
        where: { status: { not: "IN_PROGRESS" } },
        select: { examType: true, percentage: true },
      }),
      prisma.examConfiguration.findMany(),
      prisma.examSession.findMany({
        orderBy: { startedAt: "desc" },
        take: 15,
        include: {
          user: { select: { username: true, email: true } },
        },
      }),
    ]);

    const configMap = new Map<string, number>(
      configs.map((c: any) => [c.examType, c.passingScore])
    );

    let sumPct = 0;
    let passedCount = 0;
    for (const s of completedSessions) {
      sumPct += s.percentage;
      const passing = configMap.get(s.examType) ?? 70;
      if (s.percentage >= passing) passedCount += 1;
    }

    const averageScore =
      completedSessions.length > 0
        ? Math.round((sumPct / completedSessions.length) * 10) / 10
        : 0;
    const passRate =
      completedSessions.length > 0
        ? Math.round((passedCount / completedSessions.length) * 1000) / 10
        : 0;

    return NextResponse.json({
      stats: {
        totalUsers,
        totalPcepQuestions,
        totalPcapQuestions,
        totalCompletedExams,
        totalActiveExams,
        averageScore,
        passRate,
      },
      recentActivity: recentActivity.map((r: any) => ({
        id: r.id,
        username: r.user?.username ?? "Unknown",
        email: r.user?.email ?? "",
        examType: r.examType,
        score: r.score,
        totalQuestions: r.totalQuestions,
        percentage: r.percentage,
        status: r.status,
        violationCount: r.violationCount,
        startedAt: r.startedAt,
        submittedAt: r.submittedAt,
      })),
    });
  } catch (err: any) {
    if (err?.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (err?.message === "FORBIDDEN") {
      return NextResponse.json({ error: "Admin access required" }, { status: 403 });
    }
    console.error("Admin overview error:", err);
    return NextResponse.json({ error: "Failed to load admin overview." }, { status: 500 });
  }
}
