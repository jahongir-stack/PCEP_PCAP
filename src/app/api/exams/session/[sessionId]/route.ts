import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getExamActor } from "@/lib/auth";
import { saveAnswersSchema } from "@/lib/validation";
import { finalizeExamSession } from "@/lib/exam-grader";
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
    });

    if (!session) {
      return NextResponse.json({ error: "Exam session not found." }, { status: 404 });
    }

    if (session.userId !== user.id && user.role !== "ADMIN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // Check server-side timer expiration
    const now = new Date();
    if (session.status === "IN_PROGRESS" && now >= session.expiresAt) {
      const finalized = await finalizeExamSession({
        sessionId: session.id,
        status: "TIMED_OUT",
        terminationReason: "Exam time limit expired.",
      });
      return NextResponse.json({
        session: {
          id: finalized.id,
          status: finalized.status,
          terminationReason: finalized.terminationReason,
        },
        completed: true,
      });
    }

    if (session.status !== "IN_PROGRESS") {
      return NextResponse.json({
        session: {
          id: session.id,
          status: session.status,
          terminationReason: session.terminationReason,
        },
        completed: true,
      });
    }

    const config = await prisma.examConfiguration.findUnique({
      where: { examType: session.examType },
    });

    const questionIds = Array.isArray(session.selectedQuestionIds)
      ? (session.selectedQuestionIds as string[])
      : [];
    const shuffledOptions =
      (session.shuffledOptions as Record<string, string[]>) || {};

    // CRITICAL SECURITY: Never select correctAnswers or explanation during an active exam!
    const rawQuestions = await prisma.question.findMany({
      where: { id: { in: questionIds } },
      select: {
        id: true,
        examType: true,
        topic: true,
        difficulty: true,
        questionType: true,
        questionText: true,
        codeSnippet: true,
        options: true,
      },
    });

    const qMap = new Map<string, any>(rawQuestions.map((q: any) => [q.id, q]));

    const orderedQuestions = questionIds
      .map((id, idx) => {
        const q = qMap.get(id);
        if (!q) return null;

        const origOptions = Array.isArray(q.options)
          ? (q.options as QuestionOption[])
          : [];
        const optOrder = shuffledOptions[id];
        let orderedOpts = origOptions;

        if (Array.isArray(optOrder) && optOrder.length > 0) {
          const optMap = new Map(origOptions.map((o) => [o.id, o]));
          orderedOpts = optOrder
            .map((oid) => optMap.get(oid))
            .filter((o): o is QuestionOption => Boolean(o));
        }

        return {
          index: idx + 1,
          id: q.id,
          examType: q.examType,
          topic: q.topic,
          difficulty: q.difficulty,
          questionType: q.questionType,
          questionText: q.questionText,
          codeSnippet: q.codeSnippet,
          options: orderedOpts,
        };
      })
      .filter(Boolean);

    const remainingSeconds = Math.max(
      0,
      Math.floor((session.expiresAt.getTime() - now.getTime()) / 1000)
    );

    return NextResponse.json({
      completed: false,
      session: {
        id: session.id,
        examType: session.examType,
        startedAt: session.startedAt,
        expiresAt: session.expiresAt,
        remainingSeconds,
        totalQuestions: session.totalQuestions,
        userAnswers: session.userAnswers ?? {},
        flaggedQuestionIds: session.flaggedQuestionIds ?? [],
        violationCount: session.violationCount,
        fullscreenExitCount: session.fullscreenExitCount,
        tabSwitchCount: session.tabSwitchCount,
        status: session.status,
      },
      config: {
        violationLimit: config?.violationLimit ?? 3,
        allowedFullscreenExits: config?.allowedFullscreenExits ?? 2,
        allowedTabSwitches: config?.allowedTabSwitches ?? 2,
        autoSubmitOnViolation: config?.autoSubmitOnViolation ?? true,
        allowQuestionReview: config?.allowQuestionReview ?? true,
      },
      questions: orderedQuestions,
    });
  } catch (error) {
    console.error("Get exam session error:", error);
    return NextResponse.json({ error: "Failed to load exam session." }, { status: 500 });
  }
}

export async function PATCH(
  req: Request,
  { params }: { params: { sessionId: string } }
) {
  try {
    const user = await getExamActor(false);
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const session = await prisma.examSession.findUnique({
      where: { id: params.sessionId },
    });

    if (!session) {
      return NextResponse.json({ error: "Exam session not found." }, { status: 404 });
    }

    if (session.userId !== user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    if (session.status !== "IN_PROGRESS") {
      return NextResponse.json({ error: "Exam session is already closed." }, { status: 400 });
    }

    if (new Date() >= session.expiresAt) {
      await finalizeExamSession({
        sessionId: session.id,
        status: "TIMED_OUT",
        terminationReason: "Exam time limit expired.",
      });
      return NextResponse.json({ error: "Exam time limit expired.", timedOut: true }, { status: 409 });
    }

    const body = await req.json();
    const parsed = saveAnswersSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid autosave payload." }, { status: 400 });
    }

    const updateData: Record<string, any> = {};
    if (parsed.data.userAnswers !== undefined) {
      updateData.userAnswers = parsed.data.userAnswers;
    }
    if (parsed.data.flaggedQuestionIds !== undefined) {
      updateData.flaggedQuestionIds = parsed.data.flaggedQuestionIds;
    }

    await prisma.examSession.update({
      where: { id: session.id },
      data: updateData,
    });

    return NextResponse.json({ saved: true, savedAt: new Date().toISOString() });
  } catch (error) {
    console.error("Autosave exam session error:", error);
    return NextResponse.json({ error: "Failed to save answers." }, { status: 500 });
  }
}
