import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getExamActor } from "@/lib/auth";
import { monitoringEventSchema } from "@/lib/validation";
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
      return NextResponse.json({ error: "Session not found." }, { status: 404 });
    }

    if (session.userId !== user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    if (session.status !== "IN_PROGRESS") {
      return NextResponse.json({
        terminated: session.status === "TERMINATED",
        status: session.status,
        violationCount: session.violationCount,
      });
    }

    const body = await req.json();
    const parsed = monitoringEventSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid monitoring event." }, { status: 400 });
    }

    const { eventType, details } = parsed.data;

    await prisma.monitoringEvent.create({
      data: {
        examSessionId: session.id,
        eventType,
        details: details ?? null,
      },
    });

    if (eventType === "FULLSCREEN_REENTER") {
      return NextResponse.json({
        terminated: false,
        violationCount: session.violationCount,
      });
    }

    const config = await prisma.examConfiguration.findUnique({
      where: { examType: session.examType },
    });

    const violationLimit = config?.violationLimit ?? 3;
    const allowedFullscreenExits = config?.allowedFullscreenExits ?? 2;
    const allowedTabSwitches = config?.allowedTabSwitches ?? 2;
    const autoSubmitOnViolation = config?.autoSubmitOnViolation ?? true;

    const nextViolationCount = session.violationCount + 1;
    const nextFullscreenExitCount =
      eventType === "FULLSCREEN_EXIT"
        ? session.fullscreenExitCount + 1
        : session.fullscreenExitCount;
    const nextTabSwitchCount =
      eventType === "TAB_SWITCH" || eventType === "WINDOW_BLUR"
        ? session.tabSwitchCount + 1
        : session.tabSwitchCount;

    await prisma.examSession.update({
      where: { id: session.id },
      data: {
        violationCount: nextViolationCount,
        fullscreenExitCount: nextFullscreenExitCount,
        tabSwitchCount: nextTabSwitchCount,
      },
    });

    const limitExceeded =
      nextViolationCount > violationLimit ||
      nextFullscreenExitCount > allowedFullscreenExits ||
      nextTabSwitchCount > allowedTabSwitches;

    if (limitExceeded && autoSubmitOnViolation) {
      const reason =
        nextFullscreenExitCount > allowedFullscreenExits
          ? `Exceeded maximum allowed fullscreen exits (${allowedFullscreenExits}).`
          : nextTabSwitchCount > allowedTabSwitches
            ? `Exceeded maximum allowed tab/window switches (${allowedTabSwitches}).`
            : `Exceeded maximum violation limit (${violationLimit}).`;

      await finalizeExamSession({
        sessionId: session.id,
        status: "TERMINATED",
        terminationReason: reason,
      });

      return NextResponse.json({
        terminated: true,
        terminationReason: reason,
        violationCount: nextViolationCount,
        violationLimit,
      });
    }

    return NextResponse.json({
      terminated: false,
      violationCount: nextViolationCount,
      violationLimit,
      fullscreenExitCount: nextFullscreenExitCount,
      tabSwitchCount: nextTabSwitchCount,
    });
  } catch (error) {
    console.error("Monitor event error:", error);
    return NextResponse.json({ error: "Failed to record monitoring event." }, { status: 500 });
  }
}
