import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { examConfigSchema } from "@/lib/validation";

export async function GET() {
  try {
    await requireAdmin();
    const configs = await prisma.examConfiguration.findMany({
      orderBy: { examType: "asc" },
    });
    return NextResponse.json({ configs });
  } catch (err: any) {
    if (err?.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (err?.message === "FORBIDDEN") {
      return NextResponse.json({ error: "Admin access required" }, { status: 403 });
    }
    return NextResponse.json({ error: "Failed to load exam configs." }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  try {
    await requireAdmin();
    const body = await req.json();
    const parsed = examConfigSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid exam configuration." },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const updated = await prisma.examConfiguration.upsert({
      where: { examType: d.examType },
      update: {
        questionCount: d.questionCount,
        durationMinutes: d.durationMinutes,
        passingScore: d.passingScore,
        violationLimit: d.violationLimit,
        allowedFullscreenExits: d.allowedFullscreenExits,
        allowedTabSwitches: d.allowedTabSwitches,
        autoSubmitOnViolation: d.autoSubmitOnViolation,
        allowQuestionReview: d.allowQuestionReview,
        showExplanationsAfterSubmit: d.showExplanationsAfterSubmit,
        randomizeQuestions: d.randomizeQuestions,
        randomizeOptions: d.randomizeOptions,
        selectedTopics: d.selectedTopics ?? Prisma.JsonNull,
      },
      create: {
        examType: d.examType,
        questionCount: d.questionCount,
        durationMinutes: d.durationMinutes,
        passingScore: d.passingScore,
        violationLimit: d.violationLimit,
        allowedFullscreenExits: d.allowedFullscreenExits,
        allowedTabSwitches: d.allowedTabSwitches,
        autoSubmitOnViolation: d.autoSubmitOnViolation,
        allowQuestionReview: d.allowQuestionReview,
        showExplanationsAfterSubmit: d.showExplanationsAfterSubmit,
        randomizeQuestions: d.randomizeQuestions,
        randomizeOptions: d.randomizeOptions,
        selectedTopics: d.selectedTopics ?? Prisma.JsonNull,
      },
    });

    return NextResponse.json({ config: updated });
  } catch (err: any) {
    if (err?.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (err?.message === "FORBIDDEN") {
      return NextResponse.json({ error: "Admin access required" }, { status: 403 });
    }
    return NextResponse.json({ error: "Failed to save exam config." }, { status: 500 });
  }
}