import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getAdminSession } from "@/lib/admin-auth";

const createQuestionSchema = z.object({
  examType: z.enum(["PCEP", "PCAP"]),
  topic: z.string().min(2).max(100),
  difficulty: z.enum(["Easy", "Medium", "Hard"]),
  questionType: z.enum(["single_choice", "multiple_choice", "true_false", "code_output"]),
  questionText: z.string().min(5),
  codeSnippet: z.string().optional().nullable(),
  options: z
    .array(
      z.object({
        id: z.string().min(1),
        text: z.string().min(1),
      })
    )
    .min(2),
  correctAnswers: z.array(z.string().min(1)).min(1),
  explanation: z.string().min(3),
});

export async function POST(req: Request) {
  const admin = await getAdminSession();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = createQuestionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid question payload." },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const created = await prisma.question.create({
      data: {
        examType: d.examType,
        topic: d.topic.trim(),
        difficulty: d.difficulty,
        questionType: d.questionType,
        questionText: d.questionText.trim(),
        codeSnippet: d.codeSnippet?.trim() ? d.codeSnippet : null,
        options: d.options,
        correctAnswers: d.correctAnswers,
        explanation: d.explanation.trim(),
        isActive: true,
      },
    });

    return NextResponse.json({ question: created }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Database error while creating question." },
      { status: 500 }
    );
  }
}
