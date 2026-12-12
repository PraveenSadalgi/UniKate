import { z } from "zod";

export const mockInterviewMessageSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().trim().min(1).max(3000),
});

export type MockInterviewMessage = z.infer<typeof mockInterviewMessageSchema>;

export const mockInterviewRequestSchema = z.object({
  jobId: z.string().uuid("Valid job ID is required."),
  roundFocus: z.enum(["mixed", "technical", "behavioral"]).default("mixed"),
  messages: z.array(mockInterviewMessageSchema).max(20).default([]),
});

const safeBoundedScore = z
  .union([z.number(), z.string(), z.null(), z.undefined()])
  .optional()
  .transform((val) => {
    if (val === null || val === undefined || val === "") return null;
    const n = typeof val === "number" ? val : Number(val);
    if (!Number.isFinite(n)) return null;
    return Math.max(0, Math.min(100, Math.round(n)));
  });

const safeStringArray = (max: number) =>
  z
    .array(z.string())
    .optional()
    .default([])
    .transform((items) =>
      items
        .map((i) => i.trim())
        .filter((i) => i.length > 0)
        .slice(0, max)
    );

export const mockInterviewGeminiResponseSchema = z.object({
  assistantReply: z.string().trim().min(1).max(2000),
  questionNumber: z
    .union([z.number(), z.string()])
    .optional()
    .default(1)
    .transform((v) => {
      const n = Number(v);
      return Number.isFinite(n) ? Math.max(1, Math.min(10, Math.round(n))) : 1;
    }),
  isComplete: z.boolean().optional().default(false),
  feedbackScore: safeBoundedScore,
  strengths: safeStringArray(5),
  improvementTopics: safeStringArray(5),
  coachingNote: z
    .union([z.string(), z.null(), z.undefined()])
    .optional()
    .transform((v) => (typeof v === "string" && v.trim() ? v.trim().slice(0, 600) : null)),
});

export type MockInterviewTurnResult = z.infer<typeof mockInterviewGeminiResponseSchema>;
