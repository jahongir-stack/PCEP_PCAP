import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getExamActor } from "@/lib/auth";
import { finalizeExamSession } from "@/lib/exam-grader";

export async function POST(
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

    // Optional final answer sync from client before grading
    try {
      const body = await req.json();
      if (body && typeof body.userAnswers === "object" && session.status === "IN_PROGRESS") {
        await prisma.examSession.update({
          where: { id: session.id },
          data: {
            userAnswers: body.userAnswers,
            ...(Array.isArray(body.flaggedQuestionIds)
              ? { flaggedQuestionIds: body.flaggedQuestionIds }
              : {}),
          },
        });
      }
    } catch {
      // Body is optional on submit
    }

    const now = new Date();
    const isTimedOut = now > new Date(session.expiresAt.getTime() + 10_000);

    const finalized = await finalizeExamSession({
      sessionId: session.id,
      status: isTimedOut ? "TIMED_OUT" : "COMPLETED",
      terminationReason: isTimedOut ? "Exam time limit expired." : null,
    });

    return NextResponse.json({
      sessionId: finalized.id,
      status: finalized.status,
      score: finalized.score,
      totalQuestions: finalized.totalQuestions,
      percentage: finalized.percentage,
    });
  } catch (error) {
    console.error("Submit exam error:", error);
    return NextResponse.json({ error: "Failed to submit exam." }, { status: 500 });
  }
}
