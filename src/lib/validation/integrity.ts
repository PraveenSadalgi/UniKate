import { z } from "zod";
import type { IntegrityEventType, RecommendationDecision } from "@/types/database";

export const INTEGRITY_EVENT_TYPES = [
  "multiple_faces",
  "face_not_visible",
  "page_hidden",
  "camera_interrupted",
  "microphone_interrupted",
  "network_disconnected",
] as const satisfies readonly IntegrityEventType[];

export const RECOMMENDATION_DECISIONS = [
  "strong_hire",
  "hire",
  "hold",
  "no_hire",
] as const satisfies readonly RecommendationDecision[];

export const INTEGRITY_EVENT_LABELS: Record<IntegrityEventType, string> = {
  multiple_faces: "Multiple faces in camera frame",
  face_not_visible: "Candidate face not visible",
  page_hidden: "Interview page hidden / backgrounded",
  camera_interrupted: "Camera stream interrupted",
  microphone_interrupted: "Microphone stream interrupted",
  network_disconnected: "Network connection interrupted",
};

export const INTEGRITY_EVENT_GUIDANCE: Record<IntegrityEventType, string> = {
  multiple_faces:
    "More than one face was briefly detected in the frame. Confirm whether background movement or shared study spaces explain this.",
  face_not_visible:
    "Face remained outside the camera frame past the threshold. Lighting, posture shifts, or note-reading can cause this.",
  page_hidden:
    "The interview browser tab became hidden. Browser notifications or accidental window switches can trigger this.",
  camera_interrupted:
    "The video track stopped or muted unexpectedly due to hardware or permission changes.",
  microphone_interrupted:
    "The audio track stopped unexpectedly due to device switching or permission changes.",
  network_disconnected:
    "Peer or browser network connectivity dropped temporarily.",
};

export const RECOMMENDATION_LABELS: Record<RecommendationDecision, string> = {
  strong_hire: "Strong Hire",
  hire: "Hire",
  hold: "Hold / Further Review",
  no_hire: "No Hire",
};

export const interviewConsentSchema = z.object({
  monitoringConsented: z.boolean(),
  accommodationRequested: z.boolean().default(false),
  accommodationNotes: z.string().trim().max(1000).optional().default(""),
});

export const integrityEventSchema = z.object({
  eventType: z.enum(INTEGRITY_EVENT_TYPES),
  durationSeconds: z.number().int().min(0).max(86400).nullable().optional(),
  metadata: z
    .record(z.string(), z.union([z.string(), z.number(), z.boolean(), z.null()]))
    .optional()
    .default({}),
});

export const interviewFeedbackSchema = z.object({
  technicalScore: z.number().int().min(1).max(5).nullable().optional(),
  communicationScore: z.number().int().min(1).max(5).nullable().optional(),
  problemSolvingScore: z.number().int().min(1).max(5).nullable().optional(),
  strengths: z.string().trim().max(3000).optional().default(""),
  areasForImprovement: z.string().trim().max(3000).optional().default(""),
  internalRemarks: z.string().trim().max(3000).optional().default(""),
  recommendation: z.enum(RECOMMENDATION_DECISIONS),
  shareWithStudent: z.boolean().default(false),
  studentVisibleFeedback: z.string().trim().max(3000).optional().default(""),
  suggestedLearningTopics: z
    .array(z.string().trim().min(1).max(80))
    .max(10)
    .optional()
    .default([]),
});

export interface IntegrityRuleConfig {
  persistenceMs: number;
  cooldownMs: number;
}

export const DEFAULT_INTEGRITY_RULES: Record<
  IntegrityEventType,
  IntegrityRuleConfig
> = {
  multiple_faces: { persistenceMs: 2500, cooldownMs: 20000 },
  face_not_visible: { persistenceMs: 4500, cooldownMs: 20000 },
  page_hidden: { persistenceMs: 1000, cooldownMs: 10000 },
  camera_interrupted: { persistenceMs: 1500, cooldownMs: 15000 },
  microphone_interrupted: { persistenceMs: 1500, cooldownMs: 15000 },
  network_disconnected: { persistenceMs: 2000, cooldownMs: 15000 },
};

export interface IntegritySignalState {
  activeSinceMs: number | null;
  lastEmittedMs: number | null;
}

export type IntegrityTrackerState = Record<
  IntegrityEventType,
  IntegritySignalState
>;

export function createIntegrityTrackerState(): IntegrityTrackerState {
  return {
    multiple_faces: { activeSinceMs: null, lastEmittedMs: null },
    face_not_visible: { activeSinceMs: null, lastEmittedMs: null },
    page_hidden: { activeSinceMs: null, lastEmittedMs: null },
    camera_interrupted: { activeSinceMs: null, lastEmittedMs: null },
    microphone_interrupted: { activeSinceMs: null, lastEmittedMs: null },
    network_disconnected: { activeSinceMs: null, lastEmittedMs: null },
  };
}

/**
 * Pure persistence + cooldown evaluator for observable integrity signals.
 * Prevents transient frame flickers from creating noisy flags and enforces
 * cooldown intervals before emitting a repeated observation.
 */
export function evaluateSignalObservation(
  tracker: IntegrityTrackerState,
  eventType: IntegrityEventType,
  isActive: boolean,
  nowMs: number,
  rules: Record<IntegrityEventType, IntegrityRuleConfig> = DEFAULT_INTEGRITY_RULES
): { shouldEmit: boolean; durationSeconds: number } {
  const signal = tracker[eventType];
  const rule = rules[eventType];

  if (!isActive) {
    signal.activeSinceMs = null;
    return { shouldEmit: false, durationSeconds: 0 };
  }

  if (signal.activeSinceMs === null) {
    signal.activeSinceMs = nowMs;
  }

  const elapsedMs = Math.max(0, nowMs - signal.activeSinceMs);
  if (elapsedMs < rule.persistenceMs) {
    return { shouldEmit: false, durationSeconds: 0 };
  }

  if (
    signal.lastEmittedMs !== null &&
    nowMs - signal.lastEmittedMs < rule.cooldownMs
  ) {
    return { shouldEmit: false, durationSeconds: 0 };
  }

  signal.lastEmittedMs = nowMs;
  return {
    shouldEmit: true,
    durationSeconds: Math.max(1, Math.round(elapsedMs / 1000)),
  };
}

export type IntegrityEnforcementAction = "none" | "warn" | "kick";

/**
 * Escalates student session integrity strikes cleanly:
 * - < 2 events: no warning
 * - 2 events: issue formal in-room warning
 * - >= 3 events: remove student from the active meeting room
 */
export function evaluateIntegrityStrikePolicy(eventCount: number): {
  action: IntegrityEnforcementAction;
  message: string | null;
} {
  if (eventCount >= 3) {
    return {
      action: "kick",
      message:
        "You have been removed from the interview meeting after 3 recorded integrity violations.",
    };
  }
  if (eventCount === 2) {
    return {
      action: "warn",
      message:
        "Warning (2/3): Two integrity violations have been detected. One more violation will automatically remove you from the meeting.",
    };
  }
  return { action: "none", message: null };
}
