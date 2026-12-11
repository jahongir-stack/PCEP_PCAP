import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { questionSchema } from "@/lib/validation";

export async function GET(
  _req: Request,
  { params }: { params: { id: string } }
) {
  try {
    await requireAdmin();
    const question = await prisma.question.findUnique({ where: { id: params.id } });
    if (!question) {
      return NextResponse.json({ error: "Question not found." }, { status: 404 });
    }
    return NextResponse.json({ question });
  } catch (err: any) {
    if (err?.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (err?.message === "FORBIDDEN") {
      return NextResponse.json({ error: "Admin access required" }, { status: 403 });
    }
    return NextResponse.json({ error: "Failed to fetch question." }, { status: 500 });
  }
}

export async function PUT(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    await requireAdmin();
    const body = await req.json();
    const parsed = questionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid question data." },
        { status: 400 }
      );
    }

    const updated = await prisma.question.update({
      where: { id: params.id },
      data: {
        examType: parsed.data.examType,
        topic: parsed.data.topic,
        difficulty: parsed.data.difficulty,
        questionType: parsed.data.questionType,
        questionText: parsed.data.questionText,
        codeSnippet: parsed.data.codeSnippet || null,
        options: parsed.data.options,
        correctAnswers: parsed.data.correctAnswers,
        explanation: parsed.data.explanation,
        isActive: parsed.data.isActive ?? true,
      },
    });

    return NextResponse.json({ question: updated });
  } catch (err: any) {
    if (err?.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (err?.message === "FORBIDDEN") {
      return NextResponse.json({ error: "Admin access required" }, { status: 403 });
    }
    return NextResponse.json({ error: "Failed to update question." }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: { id: string } }
) {
  try {
    await requireAdmin();
    await prisma.question.delete({ where: { id: params.id } });
    return NextResponse.json({ deleted: true });
  } catch (err: any) {
    if (err?.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (err?.message === "FORBIDDEN") {
      return NextResponse.json({ error: "Admin access required" }, { status: 403 });
    }
    return NextResponse.json({ error: "Failed to delete question." }, { status: 500 });
  }
}

// Duplicate a question
export async function POST(
  _req: Request,
  { params }: { params: { id: string } }
) {
  try {
    await requireAdmin();
    const source = await prisma.question.findUnique({ where: { id: params.id } });
    if (!source) {
      return NextResponse.json({ error: "Question not found." }, { status: 404 });
    }

    const duplicated = await prisma.question.create({
      data: {
        examType: source.examType,
        topic: source.topic,
        difficulty: source.difficulty,
        questionType: source.questionType,
        questionText: `${source.questionText} (Copy)`,
        codeSnippet: source.codeSnippet,
        options: source.options as any,
        correctAnswers: source.correctAnswers as any,
        explanation: source.explanation,
        isActive: source.isActive,
      },
    });

    return NextResponse.json({ question: duplicated }, { status: 201 });
  } catch (err: any) {
    if (err?.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (err?.message === "FORBIDDEN") {
      return NextResponse.json({ error: "Admin access required" }, { status: 403 });
    }
    return NextResponse.json({ error: "Failed to duplicate question." }, { status: 500 });
  }
}
