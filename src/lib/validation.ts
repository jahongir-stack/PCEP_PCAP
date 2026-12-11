import { z } from "zod";

export const registerSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3, "Username must be at least 3 characters")
    .max(32, "Username must be at most 32 characters")
    .regex(/^[a-zA-Z0-9_.-]+$/, "Username may only contain letters, numbers, underscores, dots, and hyphens"),
  email: z.string().trim().email("Valid email address is required").toLowerCase(),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128, "Password is too long"),
});

export const loginSchema = z.object({
  identifier: z.string().trim().min(1, "Email or username is required"),
  password: z.string().min(1, "Password is required"),
});

export const questionOptionSchema = z.object({
  id: z.string().trim().min(1, "Option ID is required").max(20),
  text: z.string().trim().min(1, "Option text is required"),
  matchTarget: z.string().trim().optional(),
});

export const questionSchema = z.object({
  examType: z.enum(["PCEP", "PCAP"]),
  topic: z.string().trim().min(1, "Topic is required").max(100),
  difficulty: z.enum(["Easy", "Medium", "Hard"]),
  questionType: z.enum([
    "single_choice",
    "multiple_choice",
    "true_false",
    "code_output",
    "fill_in_blank",
    "matching",
  ]),
  questionText: z.string().trim().min(3, "Question text is required"),
  codeSnippet: z.string().nullable().optional(),
  options: z.array(questionOptionSchema).default([]),
  correctAnswers: z.array(z.string().trim().min(1)).min(1, "At least one correct answer is required"),
  explanation: z.string().trim().min(3, "Explanation is required"),
  isActive: z.boolean().optional().default(true),
});

export const examConfigSchema = z.object({
  examType: z.enum(["PCEP", "PCAP"]),
  questionCount: z.number().int().min(1).max(200),
  durationMinutes: z.number().int().min(1).max(300),
  passingScore: z.number().int().min(1).max(100),
  violationLimit: z.number().int().min(1).max(50),
  allowedFullscreenExits: z.number().int().min(0).max(50),
  allowedTabSwitches: z.number().int().min(0).max(50),
  autoSubmitOnViolation: z.boolean(),
  allowQuestionReview: z.boolean(),
  showExplanationsAfterSubmit: z.boolean(),
  randomizeQuestions: z.boolean(),
  randomizeOptions: z.boolean(),
  selectedTopics: z.array(z.string()).nullable().optional(),
});

export const siteSettingsSchema = z.object({
  websiteTitle: z.string().trim().min(3).max(120),
  websiteLogo: z.string().trim().nullable().optional(),
  theme: z.enum(["dark", "midnight"]).default("dark"),
  registrationEnabled: z.boolean(),
  maintenanceMode: z.boolean(),
  examReviewEnabled: z.boolean(),
  questionVisibility: z.enum(["ACTIVE_ONLY", "ALL"]).default("ACTIVE_ONLY"),
  topics: z.object({
    PCEP: z.array(z.string().trim().min(1)),
    PCAP: z.array(z.string().trim().min(1)),
  }),
});

export const startExamSchema = z.object({
  examType: z.enum(["PCEP", "PCAP"]),
  agreedToRules: z.literal(true, {
    errorMap: () => ({ message: "You must agree to the exam rules before starting." }),
  }),
  topicFilter: z.array(z.string()).optional(),
});

export const saveAnswersSchema = z.object({
  userAnswers: z.record(z.string(), z.array(z.string())).optional(),
  flaggedQuestionIds: z.array(z.string()).optional(),
});

export const monitoringEventSchema = z.object({
  eventType: z.enum([
    "FULLSCREEN_EXIT",
    "FULLSCREEN_REENTER",
    "TAB_SWITCH",
    "WINDOW_BLUR",
    "NAVIGATION_ATTEMPT",
  ]),
  details: z.string().max(500).optional(),
});
