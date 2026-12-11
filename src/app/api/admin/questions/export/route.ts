import { NextResponse } from "next/server";
import * as XLSX from "xlsx";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";

export async function GET(req: Request) {
  try {
    await requireAdmin();
    const { searchParams } = new URL(req.url);
    const format = (searchParams.get("format") || "json").toLowerCase();
    const template = searchParams.get("template") === "true";
    const examType = searchParams.get("examType");

    if (template) {
      const sampleTemplate = [
        {
          exam: "PCAP",
          topic: "OOP",
          difficulty: "Medium",
          type: "single_choice",
          question: "What is the output of the following code?",
          code: "class A:\n    pass\nprint(type(A))",
          options: [
            { id: "A", text: "<class 'class'>" },
            { id: "B", text: "<class 'type'>" },
            { id: "C", text: "<class 'object'>" },
            { id: "D", text: "<class 'function'>" },
          ],
          correct_answers: ["B"],
          explanation: "The type of a class object in Python is type.",
        },
        {
          exam: "PCEP",
          topic: "Data Collections",
          difficulty: "Easy",
          type: "multiple_choice",
          question: "Which of the following data types are mutable in Python? (Select two)",
          code: null,
          options: [
            { id: "A", text: "list" },
            { id: "B", text: "tuple" },
            { id: "C", text: "dict" },
            { id: "D", text: "str" },
          ],
          correct_answers: ["A", "C"],
          explanation: "Lists and dictionaries are mutable, whereas tuples and strings are immutable.",
        },
      ];

      return new NextResponse(JSON.stringify(sampleTemplate, null, 2), {
        headers: {
          "Content-Type": "application/json",
          "Content-Disposition": 'attachment; filename="question-import-template.json"',
        },
      });
    }

    const where: Record<string, any> = {};
    if (examType === "PCEP" || examType === "PCAP") {
      where.examType = examType;
    }

    const questions = await prisma.question.findMany({
      where,
      orderBy: [{ examType: "asc" }, { createdAt: "desc" }],
    });

    if (format === "json") {
      const payload = questions.map((q: any) => ({
        id: q.id,
        exam: q.examType,
        topic: q.topic,
        difficulty: q.difficulty,
        type: q.questionType,
        question: q.questionText,
        code: q.codeSnippet,
        options: q.options,
        correct_answers: q.correctAnswers,
        explanation: q.explanation,
        is_active: q.isActive,
      }));
      return new NextResponse(JSON.stringify(payload, null, 2), {
        headers: {
          "Content-Type": "application/json",
          "Content-Disposition": 'attachment; filename="questions-export.json"',
        },
      });
    }

    const flatRows = questions.map((q: any) => {
      const opts = Array.isArray(q.options) ? q.options : [];
      const optById = (id: string) =>
        opts.find((o: any) => o.id === id)?.text ?? "";
      return {
        exam: q.examType,
        topic: q.topic,
        difficulty: q.difficulty,
        type: q.questionType,
        question: q.questionText,
        code: q.codeSnippet ?? "",
        optionA: optById("A"),
        optionB: optById("B"),
        optionC: optById("C"),
        optionD: optById("D"),
        optionE: optById("E"),
        correct_answers: Array.isArray(q.correctAnswers)
          ? q.correctAnswers.join(",")
          : "",
        explanation: q.explanation,
        is_active: q.isActive,
      };
    });

    const worksheet = XLSX.utils.json_to_sheet(flatRows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Questions");

    if (format === "csv") {
      const csv = XLSX.utils.sheet_to_csv(worksheet);
      return new NextResponse(csv, {
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": 'attachment; filename="questions-export.csv"',
        },
      });
    }

    const xlsxBuffer = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" });
    return new NextResponse(xlsxBuffer, {
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": 'attachment; filename="questions-export.xlsx"',
      },
    });
  } catch (err: any) {
    if (err?.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (err?.message === "FORBIDDEN") {
      return NextResponse.json({ error: "Admin access required" }, { status: 403 });
    }
    console.error("Export error:", err);
    return NextResponse.json({ error: "Failed to export questions." }, { status: 500 });
  }
}
