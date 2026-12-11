import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getExamActor } from "@/lib/auth";

export async function GET() {
  try {
    const user = await getExamActor(false);
    if (!user) {
      return NextResponse.json({ history: [] });
    }

    const [sessions, configs] = await Promise.all([
      prisma.examSession.findMany({
        where: { userId: user.id },
        orderBy: { startedAt: "desc" },
        select: {
          id: true,
          examType: true,
          score: true,
          totalQuestions: true,
          percentage: true,
          status: true,
          terminationReason: true,
          violationCount: true,
          timeSpent: true,
          startedAt: true,
          submittedAt: true,
        },
      }),
      prisma.examConfiguration.findMany(),
    ]);

    const configMap = new Map<string, number>(
      configs.map((c: any) => [c.examType, c.passingScore])
    );

    const history = sessions.map((s: any) => {
      const passingScore = configMap.get(s.examType) ?? 70;
      return {
        ...s,
        passingScore,
        passed: s.status !== "IN_PROGRESS" ? s.percentage >= passingScore : null,
      };
    });

    return NextResponse.json({ history });
  } catch (error) {
    console.error("User history error:", error);
    return NextResponse.json({ error: "Failed to load exam history." }, { status: 500 });
  }
}
