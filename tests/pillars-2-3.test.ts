import { describe, expect, it } from "vitest";
import {
  buildVideoChapters,
  formatChapterTimestamp,
} from "@/lib/learning/chapters";
import {
  mockInterviewGeminiResponseSchema,
  mockInterviewRequestSchema,
} from "@/lib/validation/mock-interview";
import {
  formatShareExpiryCountdown,
  jobApplicationSchema,
} from "@/lib/validation/student";

describe("Learn-Match & Verify-Passport Enhancements", () => {
  it("computes weighted video chapter seek timestamps from storyboard scenes", () => {
    const chapters = buildVideoChapters(
      [
        {
          scene_number: 1,
          visual_type: "definition",
          heading: "What is Docker?",
          narration_script: "a".repeat(100),
        },
        {
          scene_number: 2,
          visual_type: "code_example",
          heading: "Writing a Dockerfile",
          narration_script: "b".repeat(200),
          code_snippet: "FROM node:20-alpine\nWORKDIR /app",
        },
      ],
      90
    );

    expect(chapters).toHaveLength(2);
    expect(chapters[0]?.startSeconds).toBe(0);
    expect(chapters[1]?.startSeconds).toBe(30);
    expect(chapters[1]?.codeSnippet).toContain("FROM node:20-alpine");
    expect(formatChapterTimestamp(125)).toBe("2:05");
  });

  it("validates mock interview requests and clamps AI feedback scores safely", () => {
    const badReq = mockInterviewRequestSchema.safeParse({
      jobId: "not-a-uuid",
      roundFocus: "technical",
      messages: [],
    });
    expect(badReq.success).toBe(false);

    const parsedReply = mockInterviewGeminiResponseSchema.parse({
      assistantReply: "Great explanation! Next, how would you index a high-write table?",
      questionNumber: 3,
      isComplete: false,
      feedbackScore: 120,
      strengths: ["Clear mental model"],
      improvementTopics: ["B-Tree Indexing"],
    });

    expect(parsedReply.feedbackScore).toBe(100);
    expect(parsedReply.improvementTopics).toEqual(["B-Tree Indexing"]);
  });

  it("formats Vault document sharing expiry countdowns accurately", () => {
    const baseNow = Date.UTC(2026, 5, 1, 12, 0, 0);

    expect(formatShareExpiryCountdown(null, "2026-05-01T00:00:00Z", baseNow)).toEqual({
      label: "Revoked",
      tone: "neutral",
    });

    expect(formatShareExpiryCountdown(null, null, baseNow)).toEqual({
      label: "Active (No expiry)",
      tone: "success",
    });

    const inThreeHours = new Date(baseNow + 3 * 3_600_000 + 15 * 60_000).toISOString();
    expect(formatShareExpiryCountdown(inThreeHours, null, baseNow)).toEqual({
      label: "Expires in 3h 15m",
      tone: "warning",
    });

    const inFiveDays = new Date(baseNow + 5 * 86_400_000 + 2 * 3_600_000).toISOString();
    expect(formatShareExpiryCountdown(inFiveDays, null, baseNow)).toEqual({
      label: "Expires in 5d 2h",
      tone: "success",
    });

    const expiredYesterday = new Date(baseNow - 86_400_000).toISOString();
    expect(formatShareExpiryCountdown(expiredYesterday, null, baseNow)).toEqual({
      label: "Expired",
      tone: "destructive",
    });
  });

  it("requires a resume and cover letter when applying for a job", () => {
    const validUuid = "11111111-1111-4111-8111-111111111111";
    const resumeUuid = "22222222-2222-4222-8222-222222222222";
    const docUuid = "33333333-3333-4333-8333-333333333333";

    const missingAll = jobApplicationSchema.safeParse({
      jobId: validUuid,
      resumeDocumentId: null,
      supportingDocumentIds: [],
      coverLetter: "",
    });
    expect(missingAll.success).toBe(false);

    const shortCover = jobApplicationSchema.safeParse({
      jobId: validUuid,
      resumeDocumentId: resumeUuid,
      supportingDocumentIds: [docUuid],
      coverLetter: "Hi",
    });
    expect(shortCover.success).toBe(false);

    const validApp = jobApplicationSchema.safeParse({
      jobId: validUuid,
      resumeDocumentId: resumeUuid,
      supportingDocumentIds: [docUuid],
      coverLetter: "Built React & Node.js projects and eager to contribute to your team.",
    });
    expect(validApp.success).toBe(true);
  });
});
