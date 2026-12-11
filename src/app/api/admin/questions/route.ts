import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { questionSchema } from "@/lib/validation";

export async function GET(req: Request) {
  try {
    await requireAdmin();
    const { searchParams } = new URL(req.url);

    const examType = searchParams.get("examType");
    const topic = searchParams.get("topic");
    const difficulty = searchParams.get("difficulty");
    const questionType = searchParams.get("questionType");
    const search = searchParams.get("search")?.trim();
    const page = Math.max(1, Number(searchParams.get("page") || "1"));
    const limit = Math.min(100, Math.max(1, Number(searchParams.get("limit") || "25")));

    const where: Record<string, any> = {};
    if (examType === "PCEP" || examType === "PCAP") where.examType = examType;
    if (topic && topic !== "ALL") where.topic = topic;
    if (difficulty === "Easy" || difficulty === "Medium" || difficulty === "Hard") {
      where.difficulty = difficulty;
    }
    if (questionType && questionType !== "ALL") where.questionType = questionType;
    if (search) {
      where.OR = [
        { questionText: { contains: search, mode: "insensitive" } },
        { topic: { contains: search, mode: "insensitive" } },
        { codeSnippet: { contains: search, mode: "insensitive" } },
      ];
    }

    const [total, questions] = await Promise.all([
      prisma.question.count({ where }),
      prisma.question.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);

    return NextResponse.json({
      questions,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (err: any) {
    if (err?.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (err?.message === "FORBIDDEN") {
      return NextResponse.json({ error: "Admin access required" }, { status: 403 });
    }
    console.error("Admin questions GET error:", err);
    return NextResponse.json({ error: "Failed to load questions." }, { status: 500 });
  }
}

export async function POST(req: Request) {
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

    const created = await prisma.question.create({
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

    return NextResponse.json({ question: created }, { status: 201 });
  } catch (err: any) {
    if (err?.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (err?.message === "FORBIDDEN") {
      return NextResponse.json({ error: "Admin access required" }, { status: 403 });
    }
    console.error("Admin question POST error:", err);
    return NextResponse.json({ error: "Failed to create question." }, { status: 500 });
  }
}
