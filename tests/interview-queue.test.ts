import { describe, expect, it } from "vitest";
import {
  buildSequentialSlots,
  calculateWaitingMetrics,
  createPanelSchema,
  INTERVIEW_STATUS_LABELS,
  queueReorderSchema,
  rescheduleInterviewSchema,
  scheduleInterviewsSchema,
} from "@/lib/validation/interviews";

describe("Phase 9 interview scheduling & queue management", () => {
  it("supports all 9 required live queue states", () => {
    expect(Object.keys(INTERVIEW_STATUS_LABELS)).toEqual([
      "scheduled",
      "checked_in",
      "waiting",
      "up_next",
      "in_progress",
      "completed",
      "no_show",
      "cancelled",
      "rescheduled",
    ]);
  });

  it("builds sequential non-overlapping candidate slots with buffer time", () => {
    const slots = buildSequentialSlots(
      "2026-12-15T10:00:00.000Z",
      3,
      30,
      5
    );
    expect(slots).toHaveLength(3);
    expect(slots[0]).toEqual({
      startIso: "2026-12-15T10:00:00.000Z",
      endIso: "2026-12-15T10:30:00.000Z",
      queuePosition: 1,
    });
    expect(slots[1]).toEqual({
      startIso: "2026-12-15T10:35:00.000Z",
      endIso: "2026-12-15T11:05:00.000Z",
      queuePosition: 2,
    });
    expect(slots[2]).toEqual({
      startIso: "2026-12-15T11:10:00.000Z",
      endIso: "2026-12-15T11:40:00.000Z",
      queuePosition: 3,
    });
  });

  it("calculates waiting queue metrics accurately without peer data", () => {
    const metrics = calculateWaitingMetrics({
      ownQueuePosition: 3,
      aheadActiveSessions: [
        { durationMinutes: 30, status: "in_progress" },
        { durationMinutes: 30, status: "waiting" },
      ],
      defaultDurationMinutes: 30,
    });
    expect(metrics).toEqual({
      candidatesAhead: 2,
      estimatedWaitMinutes: 45,
    });
  });

  it("validates panel, schedule, reschedule, and reorder schemas", () => {
    expect(
      createPanelSchema.safeParse({
        title: "Frontend Panel",
        defaultDurationMinutes: 30,
        memberUserIds: ["11111111-1111-4111-8111-111111111111"],
      }).success
    ).toBe(true);

    expect(
      scheduleInterviewsSchema.safeParse({
        applicationIds: ["11111111-1111-4111-8111-111111111111"],
        primaryInterviewerId: "22222222-2222-4222-8222-222222222222",
        firstSlotStart: "2026-12-15T10:00:00.000Z",
        durationMinutes: 30,
        bufferMinutes: 5,
      }).success
    ).toBe(true);

    expect(
      rescheduleInterviewSchema.safeParse({
        scheduledStart: "2026-12-16T10:00:00.000Z",
        durationMinutes: 45,
        reason: "Panel requested slot adjustment",
      }).success
    ).toBe(true);

    expect(
      queueReorderSchema.safeParse({
        sessionIdsInOrder: ["11111111-1111-4111-8111-111111111111"],
      }).success
    ).toBe(true);
  });
});
