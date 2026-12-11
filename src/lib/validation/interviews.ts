import { z } from "zod";
import type { InterviewStatus } from "@/types/database";

export const createPanelSchema = z.object({
  title: z.string().trim().min(2, "Panel title is required.").max(140),
  jobId: z.string().uuid().nullable().optional(),
  defaultDurationMinutes: z.number().int().min(10).max(240).default(30),
  instructions: z.string().trim().max(2000).optional().default(""),
  memberUserIds: z.array(z.string().uuid()).min(1, "Select at least one interviewer."),
});

export const scheduleInterviewsSchema = z.object({
  applicationIds: z
    .array(z.string().uuid())
    .min(1, "Select at least one candidate application.")
    .max(50),
  panelId: z.string().uuid().nullable().optional(),
  primaryInterviewerId: z.string().uuid(),
  firstSlotStart: z
    .string()
    .trim()
    .refine((v) => !Number.isNaN(Date.parse(v)), "Provide a valid start date & time."),
  durationMinutes: z.number().int().min(10).max(240).default(30),
  bufferMinutes: z.number().int().min(0).max(60).default(5),
  instructions: z.string().trim().max(2000).optional().default(""),
});

export const rescheduleInterviewSchema = z.object({
  scheduledStart: z
    .string()
    .trim()
    .refine((v) => !Number.isNaN(Date.parse(v)), "Provide a valid start date & time."),
  durationMinutes: z.number().int().min(10).max(240),
  reason: z.string().trim().min(3, "Reason is required.").max(500),
});

export const queueReorderSchema = z.object({
  sessionIdsInOrder: z.array(z.string().uuid()).min(1).max(100),
});

export const INTERVIEW_STATUS_LABELS: Record<InterviewStatus, string> = {
  scheduled: "Scheduled",
  checked_in: "Checked In",
  waiting: "Waiting",
  up_next: "Up Next",
  in_progress: "In Progress",
  completed: "Completed",
  no_show: "No Show",
  cancelled: "Cancelled",
  rescheduled: "Rescheduled",
};

/**
 * Compute sequential interview slots with optional buffer minutes between candidates.
 */
export function buildSequentialSlots(
  firstSlotIso: string,
  count: number,
  durationMinutes: number,
  bufferMinutes = 0
): Array<{ startIso: string; endIso: string; queuePosition: number }> {
  const baseMs = new Date(firstSlotIso).getTime();
  if (!Number.isFinite(baseMs)) {
    throw new Error("Invalid firstSlotIso timestamp.");
  }

  const stepMs = (durationMinutes + bufferMinutes) * 60_000;
  const durMs = durationMinutes * 60_000;
  const slots: Array<{ startIso: string; endIso: string; queuePosition: number }> = [];

  for (let i = 0; i < count; i++) {
    const start = baseMs + i * stepMs;
    const end = start + durMs;
    slots.push({
      startIso: new Date(start).toISOString(),
      endIso: new Date(end).toISOString(),
      queuePosition: i + 1,
    });
  }

  return slots;
}

/**
 * Compute estimated wait minutes cleanly without revealing other candidates.
 */
export function calculateWaitingMetrics(input: {
  ownQueuePosition: number | null;
  aheadActiveSessions: Array<{ durationMinutes: number; status: InterviewStatus }>;
  defaultDurationMinutes: number;
}): { candidatesAhead: number; estimatedWaitMinutes: number } {
  const candidatesAhead = input.aheadActiveSessions.length;
  const estimatedWaitMinutes = input.aheadActiveSessions.reduce((sum, item) => {
    const dur = item.durationMinutes || input.defaultDurationMinutes;
    return sum + (item.status === "in_progress" ? Math.ceil(dur * 0.5) : dur);
  }, 0);

  return { candidatesAhead, estimatedWaitMinutes };
}
