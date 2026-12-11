import { describe, expect, it } from "vitest";
import {
  LEARNING_STAGE_LABELS,
  learningRequestSchema,
  MAX_LEARNING_PDF_BYTES,
  quizSubmitSchema,
  validateLearningPdfFile,
} from "@/lib/validation/learning";

describe("Phase 8 AI learning & quiz validation", () => {
  it("covers all 10 backend generation stages", () => {
    expect(Object.keys(LEARNING_STAGE_LABELS)).toHaveLength(10);
    expect(LEARNING_STAGE_LABELS.queued).toBe("Queued");
    expect(LEARNING_STAGE_LABELS.composing_video).toBe("Composing video");
    expect(LEARNING_STAGE_LABELS.completed).toBe("Completed");
  });

  it("validates learning generation requests and PDF bounds", () => {
    expect(
      learningRequestSchema.safeParse({
        sourceType: "topic",
        topicPrompt: "Explain Docker containers and images",
        explanationLevel: "beginner",
        language: "en",
        targetDurationSeconds: 180,
        voiceId: "en-US-AriaNeural",
      }).success
    ).toBe(true);

    expect(
      learningRequestSchema.safeParse({
        sourceType: "topic",
        topicPrompt: "hi",
      }).success
    ).toBe(false);

    expect(validateLearningPdfFile("application/pdf", 1024 * 1024).valid).toBe(true);
    expect(validateLearningPdfFile("text/plain", 1024).valid).toBe(false);
    expect(validateLearningPdfFile("application/pdf", 0).valid).toBe(false);
    expect(
      validateLearningPdfFile("application/pdf", MAX_LEARNING_PDF_BYTES + 1).valid
    ).toBe(false);
  });

  it("validates quiz submission payloads within 4-option index bounds", () => {
    expect(
      quizSubmitSchema.safeParse({
        answers: [
          {
            question_id: "11111111-1111-4111-8111-111111111111",
            selected_option_index: 2,
          },
        ],
      }).success
    ).toBe(true);

    expect(
      quizSubmitSchema.safeParse({
        answers: [
          {
            question_id: "11111111-1111-4111-8111-111111111111",
            selected_option_index: 4,
          },
        ],
      }).success
    ).toBe(false);
  });
});
