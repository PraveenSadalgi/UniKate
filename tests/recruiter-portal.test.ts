import { describe, expect, it } from "vitest";
import {
  applicationStatusUpdateSchema,
  companyInviteCreateSchema,
  companyProfileUpdateSchema,
  computeRecruitmentRates,
  documentAccessRequestCreateSchema,
  jobPostingSchema,
  parseEligibleCoursesInput,
} from "@/lib/validation/recruiter";

describe("Phase 6 recruiter portal & job management validation", () => {
  it("validates company profile updates and invitation roles", () => {
    expect(
      companyProfileUpdateSchema.safeParse({
        name: "UniKate Technologies",
        website: "https://unikate.example",
        contactEmail: "talent@unikate.example",
      }).success
    ).toBe(true);

    expect(
      companyInviteCreateSchema.safeParse({
        email: "panel@unikate.example",
        role: "interviewer",
      }).success
    ).toBe(true);

    // Invitations cannot escalate directly to company_owner
    expect(
      companyInviteCreateSchema.safeParse({
        email: "attacker@unikate.example",
        role: "company_owner",
      }).success
    ).toBe(false);
  });

  it("validates job postings including salary range ordering", () => {
    const valid = jobPostingSchema.safeParse({
      title: "Full-Stack Developer",
      description: "Build scalable educational and hiring workflows in Next.js and PostgreSQL.",
      employmentType: "full_time",
      workplaceType: "hybrid",
      location: "Bengaluru",
      salaryMin: 800000,
      salaryMax: 1400000,
      salaryCurrency: "INR",
      vacancies: 3,
      minCgpa: 7.5,
      minPercentage: null,
      minExperienceYears: 0,
      eligibleGraduationYears: [2026, 2027],
      mandatorySkills: ["React", "TypeScript", "SQL"],
      preferredSkills: ["Docker"],
      publishNow: true,
    });
    expect(valid.success).toBe(true);

    const invertedSalary = jobPostingSchema.safeParse({
      title: "Full-Stack Developer",
      description: "Build scalable educational and hiring workflows in Next.js and PostgreSQL.",
      employmentType: "full_time",
      workplaceType: "hybrid",
      location: "Bengaluru",
      salaryMin: 1500000,
      salaryMax: 900000,
      salaryCurrency: "INR",
      vacancies: 1,
      minCgpa: null,
      minPercentage: null,
      minExperienceYears: 0,
    });
    expect(invertedSalary.success).toBe(false);
  });

  it("parses and deduplicates eligible courses cleanly", () => {
    expect(
      parseEligibleCoursesInput("B.Tech:Computer Science, MCA, b.tech:computer science, B.E.")
    ).toEqual([
      { degree: "B.Tech", specialization: "Computer Science" },
      { degree: "MCA", specialization: null },
      { degree: "B.E.", specialization: null },
    ]);
  });

  it("computes recruitment analytics rates safely including zero denominators", () => {
    expect(
      computeRecruitmentRates({
        totalApplications: 0,
        shortlistedOrBeyondCount: 0,
        scheduledInterviewsCount: 0,
        completedInterviewsCount: 0,
        selectedCount: 0,
      })
    ).toEqual({
      shortlistRatePercent: 0,
      interviewCompletionRatePercent: 0,
      selectionRatePercent: 0,
    });

    expect(
      computeRecruitmentRates({
        totalApplications: 20,
        shortlistedOrBeyondCount: 8,
        scheduledInterviewsCount: 5,
        completedInterviewsCount: 4,
        selectedCount: 2,
      })
    ).toEqual({
      shortlistRatePercent: 40,
      interviewCompletionRatePercent: 80,
      selectionRatePercent: 10,
    });
  });

  it("validates application status updates and document requests", () => {
    expect(
      applicationStatusUpdateSchema.safeParse({
        status: "shortlisted",
        internalRemarks: "Strong TypeScript & PostgreSQL projects",
      }).success
    ).toBe(true);

    expect(
      documentAccessRequestCreateSchema.safeParse({
        studentId: "11111111-1111-4111-8111-111111111111",
        requestedCategory: "semester_marksheet",
        purpose: "Verify academic eligibility prior to interview round",
        expiresInDays: 14,
      }).success
    ).toBe(true);
  });
});
