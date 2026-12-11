import { describe, expect, it } from "vitest";
import {
  canonicalizeSkill,
  evaluateJobCompatibility,
  type JobMatchingJobInput,
  type JobMatchingStudentInput,
} from "@/lib/matching/compatibility";

const BASE_JOB: JobMatchingJobInput = {
  id: "job-1",
  title: "Full-Stack Developer",
  location: "Bengaluru",
  workplaceType: "hybrid",
  minCgpa: 7.5,
  minPercentage: null,
  minExperienceYears: 0,
  eligibleGraduationYears: [2026, 2027],
  applicationDeadline: "2027-06-01T00:00:00.000Z",
  eligibleCourses: [{ degree: "B.Tech", specialization: "Computer Science" }],
  requiredSkills: [
    { skillName: "React", isMandatory: true },
    { skillName: "Node.js", isMandatory: true },
    { skillName: "SQL", isMandatory: true },
    { skillName: "Docker", isMandatory: false },
  ],
};

const BASE_STUDENT: JobMatchingStudentInput = {
  degree: "B.Tech",
  specialization: "Computer Science & Engineering",
  graduationYear: 2027,
  cgpa: 8.8,
  percentage: null,
  skills: ["React.js", "nodejs", "SQL"],
  projectTechStacks: [["React", "Node.js", "PostgreSQL"]],
  projectCount: 2,
  internshipMonths: 3,
  certifications: [{ title: "Full-Stack React Specialization", skillsCovered: ["React"] }],
  careerInterests: ["Full-Stack Developer"],
  preferredRoles: ["Full-Stack Developer"],
  preferredLocations: ["Bengaluru"],
  hasResume: true,
};

describe("Phase 7 deterministic job compatibility & skill-gap engine", () => {
  it("canonicalizes equivalent skill spellings deterministically", () => {
    expect(canonicalizeSkill("React.js")).toBe("react");
    expect(canonicalizeSkill("nodejs")).toBe("node.js");
    expect(canonicalizeSkill("postgres")).toBe("postgresql");
  });

  it("identifies matched vs missing skills deterministically (React/Node/SQL vs Docker)", () => {
    const fixedNow = new Date("2026-12-01T00:00:00.000Z").getTime();
    const first = evaluateJobCompatibility(BASE_JOB, BASE_STUDENT, fixedNow);
    const second = evaluateJobCompatibility(BASE_JOB, BASE_STUDENT, fixedNow);

    // Deterministic & reproducible
    expect(first).toEqual(second);
    expect(first.isEligible).toBe(true);
    expect(first.matchedSkills).toEqual(["React", "Node.js", "SQL"]);
    expect(first.missingSkills).toEqual(["Docker"]);
    expect(first.explanation.weights).toEqual({
      technicalSkills: 40,
      education: 25,
      projectsAndResume: 20,
      certifications: 10,
      careerInterest: 5,
    });
    expect(first.totalScore).toBeGreaterThan(75);
    expect(first.totalScore).toBeLessThan(100);
    expect(first.explanation.disclaimer).toContain("not the probability of getting hired");
  });

  it("evaluates mandatory eligibility failures explicitly", () => {
    const fixedNow = new Date("2026-12-01T00:00:00.000Z").getTime();
    const ineligible = evaluateJobCompatibility(
      BASE_JOB,
      {
        ...BASE_STUDENT,
        degree: "B.Com",
        graduationYear: 2024,
        cgpa: 6.2,
      },
      fixedNow
    );

    expect(ineligible.isEligible).toBe(false);
    expect(ineligible.eligibilityFailures.length).toBe(3);
  });

  it("flags expired application deadlines as ineligible", () => {
    const afterDeadline = new Date("2028-01-01T00:00:00.000Z").getTime();
    const expired = evaluateJobCompatibility(BASE_JOB, BASE_STUDENT, afterDeadline);
    expect(expired.isEligible).toBe(false);
    expect(expired.eligibilityFailures).toContain("Application deadline has passed.");
  });
});
