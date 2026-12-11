import { z } from "zod";
import type { LearningStage } from "@/types/database";

export const MAX_LEARNING_PDF_BYTES = 30 * 1024 * 1024; // 30 MB
export const MAX_ACTIVE_GENERATIONS_PER_STUDENT = 3;

export const ALLOWED_NARRATION_VOICES = [
  { id: "en-US-AriaNeural", label: "Aria (English US)" },
  { id: "en-US-GuyNeural", label: "Guy (English US)" },
  { id: "en-IN-NeerjaNeural", label: "Neerja (English India)" },
  { id: "en-IN-PrabhatNeural", label: "Prabhat (English India)" },
  { id: "hi-IN-SwaraNeural", label: "Swara (Hindi India)" },
] as const;

export const LEARNING_STAGE_LABELS: Record<LearningStage, string> = {
  queued: "Queued",
  extracting_content: "Extracting educational content",
  generating_script: "Generating lesson script",
  creating_storyboard: "Creating storyboard",
  generating_narration: "Generating narration",
  rendering_slides: "Rendering slides",
  composing_video: "Composing video",
  uploading_video: "Uploading video",
  completed: "Completed",
  failed: "Failed",
};

export const learningRequestSchema = z.object({
  sourceType: z.enum(["topic", "pdf"]),
  topicPrompt: z
    .string()
    .trim()
    .min(3, "Enter a topic, concept, or question (at least 3 characters).")
    .max(600, "Topic prompt is too long."),
  explanationLevel: z
    .enum(["beginner", "intermediate", "advanced"])
    .default("intermediate"),
  language: z.string().trim().min(2).max(16).default("en"),
  targetDurationSeconds: z.number().int().min(60).max(600).default(180),
  voiceId: z.string().trim().min(3).max(80).default("en-US-AriaNeural"),
  sourceDocumentId: z.string().uuid().nullable().optional(),
  linkedSkill: z.string().trim().max(100).nullable().optional(),
  linkedJobId: z.string().uuid().nullable().optional(),
});

export const quizSubmitSchema = z.object({
  answers: z
    .array(
      z.object({
        question_id: z.string().uuid(),
        selected_option_index: z.number().int().min(0).max(3),
      })
    )
    .min(1, "Select answers for all questions."),
});

export function validateLearningPdfFile(
  mimeType: string,
  sizeBytes: number
): { valid: true } | { valid: false; error: string } {
  if (mimeType !== "application/pdf") {
    return { valid: false, error: "Learning source documents must be PDF files." };
  }
  if (sizeBytes <= 0) {
    return { valid: false, error: "Uploaded PDF file cannot be empty." };
  }
  if (sizeBytes > MAX_LEARNING_PDF_BYTES) {
    return { valid: false, error: "Learning PDF must be 30 MB or smaller." };
  }
  return { valid: true };
}
