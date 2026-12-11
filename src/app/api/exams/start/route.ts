import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getExamActor } from "@/lib/auth";
import { startExamSchema } from "@/lib/validation";
import {
  selectRandomQuestions,
  buildShuffledOptionIds,
  type QuestionOption,
} from "@/lib/randomizer";
import { finalizeExamSession } from "@/lib/exam-grader";

export async function POST(req: Request) {
  try {
    const user = await getExamActor(true);
    if (!user) {
      return NextResponse.json({ error: "Unable to initialize exam session." }, { status: 500 });
    }

    const settings = await prisma.siteSetting.findUnique({ where: { id: "global" } });
    if (settings?.maintenanceMode && user.role !== "ADMIN") {
      return NextResponse.json(
        { error: "Platform is currently in maintenance mode. Please try again later." },
        { status: 503 }
      );
    }

    const body = await req.json();
    const parsed = startExamSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid exam start request." },
        { status: 400 }
      );
    }

    const { examType, topicFilter } = parsed.data;

    // If user already has an active IN_PROGRESS session for this exam, check if expired or resume it
    const existingActive = await prisma.examSession.findFirst({
      where: { userId: user.id, examType, status: "IN_PROGRESS" },
      orderBy: { startedAt: "desc" },
    });

    if (existingActive) {
      if (new Date() >= existingActive.expiresAt) {
        await finalizeExamSession({
          sessionId: existingActive.id,
          status: "TIMED_OUT",
          terminationReason: "Exam time limit expired.",
        });
      } else {
        return NextResponse.json({ sessionId: existingActive.id, resumed: true });
      }
    }

    const config = await prisma.examConfiguration.findUnique({ where: { examType } });
    const questionCount = config?.questionCount ?? (examType === "PCEP" ? 30 : 40);
    const durationMinutes = config?.durationMinutes ?? (examType === "PCEP" ? 40 : 65);
    const randomizeQuestions = config?.randomizeQuestions ?? true;
    const randomizeOptions = config?.randomizeOptions ?? true;

    const configuredTopics = Array.isArray(config?.selectedTopics)
      ? (config.selectedTopics as string[])
      : [];
    const activeTopics =
      topicFilter && topicFilter.length > 0
        ? topicFilter
        : configuredTopics.length > 0
          ? configuredTopics
          : undefined;

    const pool: Array<{ id: string; questionType: string; options: any }> = await prisma.question.findMany({
      where: {
        examType,
        isActive: true,
        ...(activeTopics ? { topic: { in: activeTopics } } : {}),
      },
      select: {
        id: true,
        questionType: true,
        options: true,
      },
    });

    if (pool.length === 0) {
      return NextResponse.json(
        {
          error: `No active ${examType} questions are available in the database yet. Ask an administrator to upload questions.`,
        },
        { status: 400 }
      );
    }

    const selected = selectRandomQuestions(pool, questionCount, randomizeQuestions);
    const selectedQuestionIds = selected.map((q) => q.id);

    const shuffledOptions: Record<string, string[]> = {};
    for (const q of selected) {
      const opts = Array.isArray(q.options) ? (q.options as unknown as QuestionOption[]) : [];
      shuffledOptions[q.id] = buildShuffledOptionIds(opts, q.questionType, randomizeOptions);
    }

    const startedAt = new Date();
    const expiresAt = new Date(startedAt.getTime() + durationMinutes * 60 * 1000);

    const session = await prisma.examSession.create({
      data: {
        userId: user.id,
        examType,
        selectedQuestionIds,
        shuffledOptions,
        userAnswers: {},
        flaggedQuestionIds: [],
        startedAt,
        expiresAt,
        totalQuestions: selectedQuestionIds.length,
        status: "IN_PROGRESS",
      },
      select: { id: true },
    });

    return NextResponse.json({ sessionId: session.id, resumed: false }, { status: 201 });
  } catch (error) {
    console.error("Start exam error:", error);
    return NextResponse.json({ error: "Failed to start exam session." }, { status: 500 });
  }
}
