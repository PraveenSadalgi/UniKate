import { describe, expect, it } from "vitest";
import { buildRtcConfiguration } from "@/lib/webrtc/ice-config";
import {
  createIntegrityTrackerState,
  DEFAULT_INTEGRITY_RULES,
  evaluateIntegrityStrikePolicy,
  evaluateSignalObservation,
  integrityEventSchema,
  interviewConsentSchema,
  interviewFeedbackSchema,
} from "@/lib/validation/integrity";
import { isAuthorizedSessionParticipant } from "@/lib/data/interview-room";
import type { AuthenticatedContext } from "@/lib/auth/redirects";

describe("Phase 10 WebRTC & Responsible Integrity Monitoring", () => {
  it("builds STUN and conditional TURN ICE server configuration", () => {
    const stunOnly = buildRtcConfiguration({
      stunUrlsRaw: "stun:stun.l.google.com:19302, stun:stun1.l.google.com:19302",
    });
    expect(stunOnly.hasTurn).toBe(false);
    expect(stunOnly.iceServers).toEqual([
      {
        urls: [
          "stun:stun.l.google.com:19302",
          "stun:stun1.l.google.com:19302",
        ],
      },
    ]);

    const withTurn = buildRtcConfiguration({
      stunUrlsRaw: "stun:stun.l.google.com:19302",
      turnUrlsRaw: "turn:turn.unikate.example:3478",
      turnUsername: "relay-user",
      turnCredential: "relay-pass",
    });
    expect(withTurn.hasTurn).toBe(true);
    expect(withTurn.iceServers).toHaveLength(2);
    expect(withTurn.iceServers[1]).toEqual({
      urls: ["turn:turn.unikate.example:3478"],
      username: "relay-user",
      credential: "relay-pass",
    });
  });

  it("enforces persistence thresholds and cooldowns before emitting integrity events", () => {
    const tracker = createIntegrityTrackerState();
    const rule = DEFAULT_INTEGRITY_RULES.face_not_visible; // 4500ms persistence, 20000ms cooldown

    // Starts at t = 1000ms -> below persistence threshold
    expect(
      evaluateSignalObservation(tracker, "face_not_visible", true, 1000)
    ).toEqual({ shouldEmit: false, durationSeconds: 0 });

    // Transient flicker clears at t = 3000ms
    expect(
      evaluateSignalObservation(tracker, "face_not_visible", false, 3000)
    ).toEqual({ shouldEmit: false, durationSeconds: 0 });

    // Re-activates at t = 5000ms -> should NOT count previous flicker
    expect(
      evaluateSignalObservation(tracker, "face_not_visible", true, 5000)
    ).toEqual({ shouldEmit: false, durationSeconds: 0 });
    expect(
      evaluateSignalObservation(tracker, "face_not_visible", true, 8000)
    ).toEqual({ shouldEmit: false, durationSeconds: 0 });

    // Sustained at t = 10000ms (5000ms elapsed >= 4500ms) -> emits once
    expect(
      evaluateSignalObservation(tracker, "face_not_visible", true, 10000)
    ).toEqual({ shouldEmit: true, durationSeconds: 5 });

    // Suppressed inside cooldown window (< 20000ms since t = 10000ms)
    expect(
      evaluateSignalObservation(tracker, "face_not_visible", true, 18000)
    ).toEqual({ shouldEmit: false, durationSeconds: 0 });

    // Emits again after cooldown window passes
    expect(
      evaluateSignalObservation(
        tracker,
        "face_not_visible",
        true,
        10000 + rule.cooldownMs
      ).shouldEmit
    ).toBe(true);

    // Tab-switch away & return pattern (simulating throttled background timer)
    expect(
      evaluateSignalObservation(tracker, "page_hidden", true, 50000)
    ).toEqual({ shouldEmit: false, durationSeconds: 0 });
    expect(
      evaluateSignalObservation(tracker, "page_hidden", true, 52500)
    ).toEqual({ shouldEmit: true, durationSeconds: 3 });
    expect(
      evaluateSignalObservation(tracker, "page_hidden", false, 52500)
    ).toEqual({ shouldEmit: false, durationSeconds: 0 });
  });

  it("validates consent, integrity event, and structured feedback schemas", () => {
    expect(
      interviewConsentSchema.safeParse({
        monitoringConsented: true,
        accommodationRequested: true,
        accommodationNotes: "Screen reader active",
      }).success
    ).toBe(true);

    expect(
      integrityEventSchema.safeParse({
        eventType: "page_hidden",
        durationSeconds: 4,
        metadata: { source: "page_visibility_api" },
      }).success
    ).toBe(true);

    expect(
      integrityEventSchema.safeParse({
        eventType: "cheating_score_high",
      }).success
    ).toBe(false);

    expect(
      interviewFeedbackSchema.safeParse({
        technicalScore: 5,
        communicationScore: 4,
        problemSolvingScore: 4,
        recommendation: "hire",
        shareWithStudent: true,
        studentVisibleFeedback: "Strong fundamentals; review Docker networking.",
        suggestedLearningTopics: ["Docker", "System Design"],
      }).success
    ).toBe(true);

    expect(
      interviewFeedbackSchema.safeParse({
        technicalScore: 9,
        recommendation: "hire",
      }).success
    ).toBe(false);
  });

  it("enforces strict participant authorization for interview rooms", () => {
    const session = {
      company_id: "comp-1",
      student_id: "student-1",
      primary_interviewer_id: "interviewer-1",
    };

    const studentCtx = {
      userId: "student-1",
      email: "s@uni.edu",
      profile: { role: "student" },
      memberships: [],
    } as unknown as AuthenticatedContext;

    const otherStudentCtx = {
      userId: "student-2",
      email: "other@uni.edu",
      profile: { role: "student" },
      memberships: [],
    } as unknown as AuthenticatedContext;

    const interviewerCtx = {
      userId: "interviewer-1",
      email: "i@comp.com",
      profile: { role: "recruiter" },
      memberships: [{ company_id: "comp-1", role: "interviewer", is_active: true }],
    } as unknown as AuthenticatedContext;

    const outsiderRecruiterCtx = {
      userId: "recruiter-9",
      email: "x@other.com",
      profile: { role: "recruiter" },
      memberships: [{ company_id: "comp-2", role: "company_owner", is_active: true }],
    } as unknown as AuthenticatedContext;

    expect(isAuthorizedSessionParticipant(studentCtx, session)).toBe("student");
    expect(isAuthorizedSessionParticipant(otherStudentCtx, session)).toBeNull();
    expect(isAuthorizedSessionParticipant(interviewerCtx, session)).toBe(
      "interviewer"
    );
    expect(
      isAuthorizedSessionParticipant(outsiderRecruiterCtx, session)
    ).toBeNull();
  });

  it("issues warning at 2 integrity strikes and kicks from meeting at 3+", () => {
    expect(evaluateIntegrityStrikePolicy(0).action).toBe("none");
    expect(evaluateIntegrityStrikePolicy(1).action).toBe("none");

    const second = evaluateIntegrityStrikePolicy(2);
    expect(second.action).toBe("warn");
    expect(second.message).toContain("Warning");

    const third = evaluateIntegrityStrikePolicy(3);
    expect(third.action).toBe("kick");
    expect(third.message).toContain("removed");

    expect(evaluateIntegrityStrikePolicy(4).action).toBe("kick");
  });
});
