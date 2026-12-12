import { describe, expect, it } from "vitest";
import {
  aiProfileGeminiResponseSchema,
  aiProfileTurnRequestSchema,
  countCapturedProfileItems,
  EMPTY_AI_PROFILE_DRAFT,
  mergeExtractedProfileDraft,
} from "@/lib/validation/profile-assistant";

describe("AI Profile Assistant Validation & Merge", () => {
  it("normalizes partial URLs and clamps out-of-range academic numbers safely", () => {
    const parsed = aiProfileGeminiResponseSchema.parse({
      assistantReply: "Thanks! What projects have you built recently?",
      nextTopic: "projects_experience",
      isComplete: false,
      extractedPatch: {
        institution: "RV College of Engineering",
        degree: "B.E. Computer Science",
        currentSemester: 6,
        graduationYear: 2027,
        cgpa: 8.92,
        percentage: 150, // out of 0-100 range -> null
        githubUrl: "github.com/student-demo",
        linkedinUrl: "not a url",
        technicalSkills: [
          { skillName: "TypeScript", category: "technical", proficiencyLevel: "advanced" },
        ],
      },
    });

    expect(parsed.extractedPatch.githubUrl).toBe("https://github.com/student-demo");
    expect(parsed.extractedPatch.linkedinUrl).toBeNull();
    expect(parsed.extractedPatch.percentage).toBeNull();
    expect(parsed.extractedPatch.cgpa).toBe(8.92);
    expect(parsed.extractedPatch.technicalSkills).toHaveLength(1);
  });

  it("merges incremental patches without wiping prior facts or duplicating skills/projects", () => {
    const turn1 = mergeExtractedProfileDraft(EMPTY_AI_PROFILE_DRAFT, {
      institution: "BMS College of Engineering",
      degree: "B.E.",
      technicalSkills: [
        { skillName: "React", category: "technical", proficiencyLevel: "intermediate" },
      ],
      softSkills: ["Communication"],
      projects: [
        {
          title: "UniKate Smart Matcher",
          summary: "Built deterministic job scoring.",
          techStack: ["Next.js", "PostgreSQL"],
        },
      ],
    });

    const turn2 = mergeExtractedProfileDraft(turn1, {
      specialization: "Artificial Intelligence",
      graduationYear: 2026,
      technicalSkills: [
        { skillName: "react", category: "technical", proficiencyLevel: "advanced" },
        { skillName: "Docker", category: "tool", proficiencyLevel: "beginner" },
      ],
      softSkills: ["communication", "Team Leadership"],
      projects: [
        {
          title: "unikate smart matcher",
          summary: "Built deterministic job scoring with Next.js.",
          techStack: ["Next.js", "PostgreSQL", "TypeScript"],
        },
      ],
    });

    expect(turn2.institution).toBe("BMS College of Engineering");
    expect(turn2.specialization).toBe("Artificial Intelligence");
    expect(turn2.technicalSkills).toHaveLength(2);
    expect(turn2.technicalSkills.find((s) => s.skillName.toLowerCase() === "react")?.proficiencyLevel).toBe("advanced");
    expect(turn2.softSkills).toEqual(["Communication", "Team Leadership"]);
    expect(turn2.projects).toHaveLength(1);
    expect(turn2.projects[0]?.techStack).toContain("TypeScript");
    expect(countCapturedProfileItems(turn2)).toBeGreaterThanOrEqual(7);
  });

  it("rejects empty conversation history payloads", () => {
    const invalid = aiProfileTurnRequestSchema.safeParse({
      messages: [],
      currentDraft: EMPTY_AI_PROFILE_DRAFT,
    });
    expect(invalid.success).toBe(false);
  });
});
