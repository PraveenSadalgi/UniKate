import { z } from "zod";

export const companyProfileUpdateSchema = z.object({
  name: z.string().trim().min(2, "Company name is required.").max(160),
  industry: z.string().trim().max(120).optional().default(""),
  website: z
    .string()
    .trim()
    .refine(
      (v) => v === "" || /^https?:\/\/.+/.test(v),
      "Website must start with http:// or https://"
    )
    .optional()
    .default(""),
  companySize: z.string().trim().max(60).optional().default(""),
  headquarters: z.string().trim().max(160).optional().default(""),
  contactEmail: z
    .string()
    .trim()
    .refine(
      (v) => v === "" || z.string().email().safeParse(v).success,
      "Enter a valid contact email."
    )
    .optional()
    .default(""),
  contactPhone: z.string().trim().max(30).optional().default(""),
  description: z.string().trim().max(3000).optional().default(""),
});

export const companyInviteCreateSchema = z.object({
  email: z.string().trim().email("Enter a valid colleague email."),
  role: z.enum(["hiring_manager", "interviewer"]),
});

export const jobPostingSchema = z
  .object({
    title: z.string().trim().min(2, "Job title is required.").max(160),
    description: z
      .string()
      .trim()
      .min(10, "Job description must be at least 10 characters.")
      .max(8000),
    responsibilities: z.string().trim().max(4000).optional().default(""),
    employmentType: z.enum(["full_time", "internship", "part_time", "contract"]),
    workplaceType: z.enum(["on_site", "hybrid", "remote"]),
    location: z.string().trim().min(2, "Work location is required.").max(160),
    salaryMin: z.number().int().min(0).nullable(),
    salaryMax: z.number().int().min(0).nullable(),
    salaryCurrency: z.string().trim().min(3).max(6).default("INR"),
    vacancies: z.number().int().min(1).max(1000).default(1),
    minCgpa: z.number().min(0).max(10).nullable(),
    minPercentage: z.number().min(0).max(100).nullable(),
    minExperienceYears: z.number().min(0).max(50).default(0),
    eligibleGraduationYears: z.array(z.number().int().min(1990).max(2100)).default([]),
    eligibleCourses: z
      .array(
        z.object({
          degree: z.string().trim().min(1),
          specialization: z.string().trim().nullable().optional(),
        })
      )
      .default([]),
    mandatorySkills: z.array(z.string().trim().min(1)).max(40).default([]),
    preferredSkills: z.array(z.string().trim().min(1)).max(40).default([]),
    applicationDeadline: z.string().trim().optional().default(""),
    campusDriveInfo: z.string().trim().max(2000).optional().default(""),
    interviewProcessInfo: z.string().trim().max(2000).optional().default(""),
    publishNow: z.boolean().default(false),
  })
  .refine(
    (d) =>
      d.salaryMin === null || d.salaryMax === null || d.salaryMax >= d.salaryMin,
    {
      message: "Maximum salary must be greater than or equal to minimum salary.",
      path: ["salaryMax"],
    }
  );

export const applicationStatusUpdateSchema = z.object({
  status: z.enum([
    "applied",
    "under_review",
    "shortlisted",
    "interview_scheduled",
    "interviewing",
    "selected",
    "rejected",
  ]),
  internalRemarks: z.string().trim().max(2000).optional(),
  note: z.string().trim().max(500).optional(),
});

export const documentAccessRequestCreateSchema = z.object({
  studentId: z.string().uuid(),
  applicationId: z.string().uuid().optional().nullable(),
  documentId: z.string().uuid().optional().nullable(),
  requestedCategory: z
    .enum([
      "tenth_marksheet",
      "twelfth_marksheet",
      "diploma_certificate",
      "semester_marksheet",
      "degree_certificate",
      "internship_certificate",
      "course_completion_certificate",
      "hackathon_certificate",
      "achievement_certificate",
      "resume",
      "project_report",
      "recommendation_letter",
      "other",
    ])
    .optional()
    .nullable(),
  purpose: z.string().trim().min(4, "Purpose is required.").max(500),
  expiresInDays: z.number().int().min(1).max(90).optional().nullable(),
});

/**
 * Parse comma-separated courses in format "B.Tech:Computer Science, MCA"
 */
export function parseEligibleCoursesInput(
  raw: string
): Array<{ degree: string; specialization: string | null }> {
  const seen = new Set<string>();
  const courses: Array<{ degree: string; specialization: string | null }> = [];

  for (const entry of raw.split(",")) {
    const trimmed = entry.trim();
    if (!trimmed) continue;
    const [degPart, specPart] = trimmed.split(":").map((s) => s.trim());
    if (!degPart) continue;
    const spec = specPart || null;
    const key = `${degPart.toLowerCase()}::${(spec ?? "").toLowerCase()}`;
    if (!seen.has(key)) {
      seen.add(key);
      courses.push({ degree: degPart, specialization: spec });
    }
  }
  return courses;
}

/**
 * Compute database-driven recruitment analytics percentages safely.
 */
export function computeRecruitmentRates(input: {
  totalApplications: number;
  shortlistedOrBeyondCount: number;
  scheduledInterviewsCount: number;
  completedInterviewsCount: number;
  selectedCount: number;
}) {
  const safeRate = (num: number, den: number) =>
    den > 0 ? Math.round((num / den) * 1000) / 10 : 0;

  return {
    shortlistRatePercent: safeRate(
      input.shortlistedOrBeyondCount,
      input.totalApplications
    ),
    interviewCompletionRatePercent: safeRate(
      input.completedInterviewsCount,
      input.scheduledInterviewsCount
    ),
    selectionRatePercent: safeRate(input.selectedCount, input.totalApplications),
  };
}
