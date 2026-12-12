import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { StudentRecommendedJobsCard } from "@/components/student/student-recommended-jobs-card";
import type { RecommendedJobView } from "@/lib/data/student-jobs";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));

const sampleJob: RecommendedJobView = {
  job: {
    id: "11111111-1111-4111-8111-111111111111",
    company_id: "22222222-2222-4222-8222-222222222222",
    created_by: "33333333-3333-4333-8333-333333333333",
    title: "Full-Stack Intern",
    description: "Build modern Next.js applications.",
    responsibilities: null,
    employment_type: "internship",
    workplace_type: "hybrid",
    location: "Bengaluru",
    salary_min: 30000,
    salary_max: 45000,
    salary_currency: "INR",
    vacancies: 3,
    min_cgpa: 7.0,
    min_percentage: null,
    min_experience_years: 0,
    eligible_graduation_years: [2026, 2027],
    application_deadline: null,
    campus_drive_info: "Spring Drive",
    interview_process_info: "Tech + HR",
    status: "published",
    published_at: "2026-12-10T00:00:00.000Z",
    created_at: "2026-12-10T00:00:00.000Z",
    updated_at: "2026-12-10T00:00:00.000Z",
  },
  company: {
    id: "22222222-2222-4222-8222-222222222222",
    name: "Acme Labs",
    logo_url: null,
    industry: "FinTech",
    is_verified: true,
  },
  eligibleCourses: [],
  requiredSkills: [
    { skillName: "React", isMandatory: true },
    { skillName: "Docker", isMandatory: false },
  ],
  compatibility: {
    isEligible: true,
    eligibilityFailures: [],
    totalScore: 84,
    technicalSkillScore: 30,
    educationScore: 25,
    projectResumeScore: 18,
    certificationScore: 6,
    careerInterestScore: 5,
    matchedSkills: ["React"],
    missingSkills: ["Docker"],
    explanation: {
      summary: "Strong frontend match; learn Docker to maximize readiness.",
      disclaimer: "Compatibility indicates profile alignment, not hiring guarantee.",
      weights: {
        technicalSkills: 40,
        education: 25,
        projectsAndResume: 20,
        certifications: 10,
        careerInterest: 5,
      },
    },
  },
  isSaved: false,
  existingApplicationStatus: null,
};

describe("StudentRecommendedJobsCard", () => {
  it("renders compatibility score, skill links, and save action", () => {
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(new Response(JSON.stringify({ ok: true }), { status: 200 }));

    render(<StudentRecommendedJobsCard initialJobs={[sampleJob]} />);

    expect(screen.getByText("Full-Stack Intern")).toBeInTheDocument();
    expect(screen.getByText("84%")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Learn Docker/i })).toHaveAttribute(
      "href",
      "/student/learning?skill=Docker&jobId=11111111-1111-4111-8111-111111111111"
    );
    expect(screen.getByRole("link", { name: /View & Apply/i })).toHaveAttribute(
      "href",
      "/student/jobs?q=Full-Stack%20Intern"
    );

    fireEvent.click(screen.getByRole("button", { name: /^Save$/i }));
    expect(fetchSpy).toHaveBeenCalledWith("/api/student/saved-jobs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        jobId: "11111111-1111-4111-8111-111111111111",
        save: true,
      }),
    });

    fetchSpy.mockRestore();
  });
});
