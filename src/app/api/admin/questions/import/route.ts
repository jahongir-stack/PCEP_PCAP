import { NextResponse } from "next/server";
import * as XLSX from "xlsx";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { questionSchema } from "@/lib/validation";

interface RawImportItem {
  exam?: string;
  examType?: string;
  exam_type?: string;
  topic?: string;
  difficulty?: string;
  type?: string;
  questionType?: string;
  question_type?: string;
  question?: string;
  questionText?: string;
  question_text?: string;
  code?: string | null;
  codeSnippet?: string | null;
  code_snippet?: string | null;
  options?: any;
  optionA?: string;
  optionB?: string;
  optionC?: string;
  optionD?: string;
  optionE?: string;
  correct_answers?: any;
  correctAnswers?: any;
  explanation?: string;
  is_active?: boolean;
  isActive?: boolean;
}

function normalizeRow(raw: RawImportItem) {
  const examType = String(raw.exam ?? raw.examType ?? raw.exam_type ?? "")
    .trim()
    .toUpperCase();
  const topic = String(raw.topic ?? "General").trim();
  const rawDiff = String(raw.difficulty ?? "Medium").trim().toLowerCase();
  const difficulty =
    rawDiff === "easy" ? "Easy" : rawDiff === "hard" ? "Hard" : "Medium";

  const questionType = String(
    raw.type ?? raw.questionType ?? raw.question_type ?? "single_choice"
  ).trim();

  const questionText = String(
    raw.question ?? raw.questionText ?? raw.question_text ?? ""
  ).trim();

  const codeSnippet =
    raw.code ?? raw.codeSnippet ?? raw.code_snippet ?? null;

  let options = raw.options;
  if (typeof options === "string") {
    try {
      options = JSON.parse(options);
    } catch {
      options = [];
    }
  }
  if (!Array.isArray(options) || options.length === 0) {
    const built: Array<{ id: string; text: string }> = [];
    const letters = ["A", "B", "C", "D", "E"] as const;
    for (const letter of letters) {
      const val = (raw as any)[`option${letter}`] ?? (raw as any)[`option_${letter.toLowerCase()}`];
      if (val !== undefined && val !== null && String(val).trim() !== "") {
        built.push({ id: letter, text: String(val).trim() });
      }
    }
    options = built;
  }

  let correctAnswers = raw.correct_answers ?? raw.correctAnswers ?? [];
  if (typeof correctAnswers === "string") {
    const trimmed = correctAnswers.trim();
    if (trimmed.startsWith("[")) {
      try {
        correctAnswers = JSON.parse(trimmed);
      } catch {
        correctAnswers = trimmed.split(",").map((s) => s.trim()).filter(Boolean);
      }
    } else {
      correctAnswers = trimmed.split(",").map((s) => s.trim()).filter(Boolean);
    }
  }
  if (!Array.isArray(correctAnswers)) {
    correctAnswers = [];
  }

  const explanation = String(raw.explanation ?? "").trim();
  const isActive =
    raw.isActive ?? raw.is_active ?? true;

  return {
    examType,
    topic,
    difficulty,
    questionType,
    questionText,
    codeSnippet: codeSnippet ? String(codeSnippet) : null,
    options,
    correctAnswers: correctAnswers.map((c: any) => String(c).trim()),
    explanation,
    isActive: Boolean(isActive),
  };
}

export async function POST(req: Request) {
  try {
    await requireAdmin();

    const contentType = req.headers.get("content-type") || "";
    let rawItems: RawImportItem[] = [];

    if (contentType.includes("multipart/form-data")) {
      const formData = await req.formData();
      const file = formData.get("file");
      if (!file || !(file instanceof File)) {
        return NextResponse.json({ error: "No file uploaded." }, { status: 400 });
      }

      const filename = file.name.toLowerCase();
      const buffer = Buffer.from(await file.arrayBuffer());

      if (filename.endsWith(".json")) {
        const parsedJson = JSON.parse(buffer.toString("utf-8"));
        rawItems = Array.isArray(parsedJson)
          ? parsedJson
          : Array.isArray(parsedJson?.questions)
            ? parsedJson.questions
            : [parsedJson];
      } else if (filename.endsWith(".csv") || filename.endsWith(".xlsx") || filename.endsWith(".xls")) {
        const workbook = XLSX.read(buffer, { type: "buffer" });
        const firstSheet = workbook.SheetNames[0];
        if (!firstSheet) {
          return NextResponse.json({ error: "Spreadsheet has no sheets." }, { status: 400 });
        }
        rawItems = XLSX.utils.sheet_to_json<RawImportItem>(workbook.Sheets[firstSheet]);
      } else {
        return NextResponse.json(
          { error: "Unsupported file format. Please upload .json, .csv, or .xlsx." },
          { status: 400 }
        );
      }
    } else {
      const body = await req.json();
      rawItems = Array.isArray(body)
        ? body
        : Array.isArray(body?.questions)
          ? body.questions
          : [];
    }

    if (!Array.isArray(rawItems) || rawItems.length === 0) {
      return NextResponse.json(
        { error: "No questions detected in the uploaded payload." },
        { status: 400 }
      );
    }

    const existingQuestions = await prisma.question.findMany({
      select: { examType: true, questionText: true },
    });
    const existingKeys = new Set<string>(
      existingQuestions.map(
        (q: any) => `${q.examType}::${q.questionText.trim().toLowerCase()}`
      )
    );

    const validToInsert: any[] = [];
    const errors: Array<{ row: number; reason: string }> = [];
    let duplicateCount = 0;

    rawItems.forEach((raw, idx) => {
      const rowNum = idx + 1;
      const normalized = normalizeRow(raw);
      const parsed = questionSchema.safeParse(normalized);

      if (!parsed.success) {
        const issue = parsed.error.issues
          .map((i) => `${i.path.join(".")}: ${i.message}`)
          .join("; ");
        errors.push({ row: rowNum, reason: issue });
        return;
      }

      const key = `${parsed.data.examType}::${parsed.data.questionText.trim().toLowerCase()}`;
      if (existingKeys.has(key)) {
        duplicateCount += 1;
        errors.push({
          row: rowNum,
          reason: `Duplicate question already exists for ${parsed.data.examType}.`,
        });
        return;
      }

      existingKeys.add(key);
      validToInsert.push({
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
      });
    });

    if (validToInsert.length > 0) {
      await prisma.question.createMany({
        data: validToInsert,
      });
    }

    return NextResponse.json({
      totalDetected: rawItems.length,
      importedCount: validToInsert.length,
      duplicateCount,
      failedCount: errors.length - duplicateCount,
      errors,
    });
  } catch (err: any) {
    if (err?.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (err?.message === "FORBIDDEN") {
      return NextResponse.json({ error: "Admin access required" }, { status: 403 });
    }
    console.error("Bulk import error:", err);
    return NextResponse.json(
      { error: "Failed to process bulk import. Check file syntax and try again." },
      { status: 500 }
    );
  }
}
