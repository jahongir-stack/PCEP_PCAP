import fs from "fs";
import path from "path";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function seedQuestionsFromDataDir() {
  const dataDir = path.join(process.cwd(), "prisma", "data");
  if (!fs.existsSync(dataDir)) return;

  const files = fs.readdirSync(dataDir).filter((f) => f.endsWith(".json"));
  if (files.length === 0) return;

  const existing = await prisma.question.findMany({
    select: { examType: true, questionText: true, codeSnippet: true, options: true },
  });
  const makeKey = (exam: string, q: string, code: string | null | undefined, opts: unknown) =>
    `${exam}::${q.trim().toLowerCase()}::${String(code || "").trim()}::${JSON.stringify(opts || [])}`;
  const existingKeys = new Set(
    existing.map((q: any) => makeKey(q.examType, q.questionText, q.codeSnippet, q.options))
  );

  let insertedCount = 0;

  for (const file of files) {
    const raw = fs.readFileSync(path.join(dataDir, file), "utf-8");
    const items = JSON.parse(raw);
    if (!Array.isArray(items)) continue;

    const toInsert: any[] = [];
    for (const item of items) {
      const examType = item.exam === "PCEP" ? "PCEP" : "PCAP";
      const questionText = String(item.question || "").trim();
      if (!questionText) continue;

      const opts = Array.isArray(item.options) ? item.options : [];
      const key = makeKey(examType, questionText, item.code, opts);
      if (existingKeys.has(key)) continue;
      existingKeys.add(key);

      toInsert.push({
        examType,
        topic: String(item.topic || "General"),
        difficulty:
          item.difficulty === "Easy" || item.difficulty === "Hard"
            ? item.difficulty
            : "Medium",
        questionType: item.type || "single_choice",
        questionText,
        codeSnippet: item.code ?? null,
        options: Array.isArray(item.options) ? item.options : [],
        correctAnswers: Array.isArray(item.correct_answers)
          ? item.correct_answers
          : [],
        explanation: String(item.explanation || ""),
        isActive: true,
      });
    }

    if (toInsert.length > 0) {
      await prisma.question.createMany({ data: toInsert });
      insertedCount += toInsert.length;
    }
  }

  console.log(`Seeded ${insertedCount} new question(s) from prisma/data/.`);
}

async function main() {
  const adminEmail = (process.env.ADMIN_EMAIL || "hellojahongir@gmail.com").toLowerCase();
  const adminUsername = process.env.ADMIN_USERNAME || "admin";
  const adminPassword = process.env.ADMIN_PASSWORD || "ChangeMe123!@#";

  const passwordHash = await bcrypt.hash(adminPassword, 12);

  await prisma.user.upsert({
    where: { email: adminEmail },
    update: {
      role: "ADMIN",
      isActive: true,
    },
    create: {
      username: adminUsername,
      email: adminEmail,
      passwordHash,
      role: "ADMIN",
      isActive: true,
      emailVerified: true,
    },
  });

  await prisma.examConfiguration.upsert({
    where: { examType: "PCEP" },
    update: {},
    create: {
      examType: "PCEP",
      questionCount: 30,
      durationMinutes: 40,
      passingScore: 70,
      violationLimit: 3,
      allowedFullscreenExits: 2,
      allowedTabSwitches: 2,
      autoSubmitOnViolation: true,
      allowQuestionReview: true,
      showExplanationsAfterSubmit: true,
      randomizeQuestions: true,
      randomizeOptions: true,
    },
  });

  await prisma.examConfiguration.upsert({
    where: { examType: "PCAP" },
    update: {},
    create: {
      examType: "PCAP",
      questionCount: 40,
      durationMinutes: 65,
      passingScore: 70,
      violationLimit: 3,
      allowedFullscreenExits: 2,
      allowedTabSwitches: 2,
      autoSubmitOnViolation: true,
      allowQuestionReview: true,
      showExplanationsAfterSubmit: true,
      randomizeQuestions: true,
      randomizeOptions: true,
    },
  });

  await prisma.siteSetting.upsert({
    where: { id: "global" },
    update: {},
    create: {
      id: "global",
      websiteTitle: "PYTHON CERTIFICATION MOCK EXAM",
      theme: "dark",
      registrationEnabled: true,
      maintenanceMode: false,
      examReviewEnabled: true,
      questionVisibility: "ACTIVE_ONLY",
      topics: {
        PCEP: [
          "Basic Concepts",
          "Data Types",
          "Control Flow",
          "Data Collections",
          "Functions",
          "Exceptions",
        ],
        PCAP: [
          "Modules and Packages",
          "Exceptions",
          "Strings",
          "OOP",
          "Miscellaneous",
        ],
      },
    },
  });

  await seedQuestionsFromDataDir();

  console.log("Seed completed: Admin account, PCEP/PCAP configs, SiteSettings, and question bank initialized.");
}

main()
  .catch((e) => {
    console.error("Seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
