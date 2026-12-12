import { z } from "zod";
import type { DocumentCategory } from "@/types/database";

export const DOCUMENT_CATEGORIES: Array<{
  value: DocumentCategory;
  label: string;
  bucket: "academic-documents" | "resumes";
}> = [
  { value: "resume", label: "Resume / CV", bucket: "resumes" },
  { value: "tenth_marksheet", label: "10th Standard Marksheet", bucket: "academic-documents" },
  { value: "twelfth_marksheet", label: "12th Standard Marksheet", bucket: "academic-documents" },
  { value: "diploma_certificate", label: "Diploma Certificate", bucket: "academic-documents" },
  { value: "semester_marksheet", label: "Semester Marksheet", bucket: "academic-documents" },
  { value: "degree_certificate", label: "Degree Certificate", bucket: "academic-documents" },
  { value: "internship_certificate", label: "Internship Certificate", bucket: "academic-documents" },
  { value: "course_completion_certificate", label: "Course Completion Certificate", bucket: "academic-documents" },
  { value: "hackathon_certificate", label: "Hackathon Certificate", bucket: "academic-documents" },
  { value: "achievement_certificate", label: "Achievement Certificate", bucket: "academic-documents" },
  { value: "project_report", label: "Project Report", bucket: "academic-documents" },
  { value: "recommendation_letter", label: "Recommendation Letter", bucket: "academic-documents" },
  { value: "other", label: "Other Relevant Document", bucket: "academic-documents" },
];

export const documentCategoryEnum = z.enum([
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
]);

export const ACADEMIC_ALLOWED_MIME_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export const RESUME_ALLOWED_MIME_TYPES = [
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
] as const;

export const MAX_ACADEMIC_FILE_BYTES = 25 * 1024 * 1024; // 25 MB
export const MAX_RESUME_FILE_BYTES = 15 * 1024 * 1024; // 15 MB

export function resolveBucketForCategory(
  category: DocumentCategory
): "academic-documents" | "resumes" {
  return category === "resume" ? "resumes" : "academic-documents";
}

export function validateVaultFile(
  category: DocumentCategory,
  mimeType: string,
  sizeBytes: number
): { valid: true; bucket: "academic-documents" | "resumes" } | { valid: false; error: string } {
  const bucket = resolveBucketForCategory(category);
  const maxBytes =
    bucket === "resumes" ? MAX_RESUME_FILE_BYTES : MAX_ACADEMIC_FILE_BYTES;
  const allowedMimes: readonly string[] =
    bucket === "resumes" ? RESUME_ALLOWED_MIME_TYPES : ACADEMIC_ALLOWED_MIME_TYPES;

  if (sizeBytes <= 0) {
    return { valid: false, error: "File cannot be empty." };
  }
  if (sizeBytes > maxBytes) {
    const maxMb = Math.round(maxBytes / (1024 * 1024));
    return { valid: false, error: `File exceeds the ${maxMb} MB limit for ${bucket}.` };
  }
  if (!allowedMimes.includes(mimeType)) {
    return {
      valid: false,
      error:
        bucket === "resumes"
          ? "Resumes must be PDF, DOC, or DOCX files."
          : "Academic documents must be PDF, JPEG, PNG, or WEBP files.",
    };
  }
  return { valid: true, bucket };
}

export function sanitizeStorageFileName(fileName: string): string {
  return fileName
    .trim()
    .replace(/[^a-zA-Z0-9._-]+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 100) || "document";
}

const optionalUrlSchema = z
  .string()
  .trim()
  .refine(
    (v) => v === "" || /^https?:\/\/.+/.test(v),
    "Must be a valid URL starting with http:// or https://"
  )
  .optional()
  .default("");

export const studentProfileCoreSchema = z.object({
  fullName: z.string().trim().min(2, "Full name is required.").max(120),
  phone: z.string().trim().max(30).optional().default(""),
  headline: z.string().trim().max(180).optional().default(""),
  bio: z.string().trim().max(2000).optional().default(""),
  institution: z.string().trim().max(180).optional().default(""),
  university: z.string().trim().max(180).optional().default(""),
  degree: z.string().trim().max(120).optional().default(""),
  specialization: z.string().trim().max(120).optional().default(""),
  currentSemester: z.number().int().min(1).max(16).nullable(),
  graduationYear: z.number().int().min(1990).max(2100).nullable(),
  cgpa: z.number().min(0).max(10).nullable(),
  percentage: z.number().min(0).max(100).nullable(),
  githubUrl: optionalUrlSchema,
  linkedinUrl: optionalUrlSchema,
  portfolioUrl: optionalUrlSchema,
  softSkills: z.array(z.string().trim().min(1)).max(30).default([]),
  careerInterests: z.array(z.string().trim().min(1)).max(30).default([]),
  preferredRoles: z.array(z.string().trim().min(1)).max(20).default([]),
  preferredLocations: z.array(z.string().trim().min(1)).max(20).default([]),
});

export const educationRecordSchema = z.object({
  level: z.string().trim().min(1, "Level is required.").max(60),
  institution: z.string().trim().min(2, "Institution is required.").max(180),
  boardOrUniversity: z.string().trim().max(180).optional().default(""),
  degree: z.string().trim().max(120).optional().default(""),
  specialization: z.string().trim().max(120).optional().default(""),
  startYear: z.number().int().min(1980).max(2100).nullable(),
  endYear: z.number().int().min(1980).max(2100).nullable(),
  scoreValue: z.number().min(0).max(100).nullable(),
  scoreScale: z.string().trim().max(40).optional().default(""),
  isCurrent: z.boolean().default(false),
});

export const studentSkillSchema = z.object({
  skillName: z.string().trim().min(1, "Skill name is required.").max(80),
  category: z.enum(["technical", "soft", "tool", "domain"]).default("technical"),
  proficiencyLevel: z
    .enum(["beginner", "intermediate", "advanced"])
    .default("intermediate"),
});

export const certificationSchema = z.object({
  title: z.string().trim().min(2, "Certification title is required.").max(160),
  issuingOrganization: z
    .string()
    .trim()
    .min(2, "Issuing organization is required.")
    .max(160),
  issueDate: z.string().trim().optional().default(""),
  expiryDate: z.string().trim().optional().default(""),
  credentialId: z.string().trim().max(120).optional().default(""),
  credentialUrl: optionalUrlSchema,
  skillsCovered: z.array(z.string().trim().min(1)).max(20).default([]),
});

export const internshipSchema = z.object({
  companyName: z.string().trim().min(2, "Company name is required.").max(160),
  roleTitle: z.string().trim().min(2, "Role title is required.").max(120),
  startDate: z.string().trim().min(1, "Start date is required."),
  endDate: z.string().trim().optional().default(""),
  isCurrent: z.boolean().default(false),
  description: z.string().trim().max(2000).optional().default(""),
  skillsUsed: z.array(z.string().trim().min(1)).max(25).default([]),
});

export const projectSchema = z.object({
  title: z.string().trim().min(2, "Project title is required.").max(160),
  summary: z.string().trim().min(5, "Project summary is required.").max(2000),
  techStack: z.array(z.string().trim().min(1)).max(25).default([]),
  repositoryUrl: optionalUrlSchema,
  liveUrl: optionalUrlSchema,
  highlights: z.array(z.string().trim().min(1)).max(10).default([]),
});

export const achievementSchema = z.object({
  title: z.string().trim().min(2, "Achievement title is required.").max(160),
  category: z
    .enum(["hackathon", "competition", "award", "publication", "leadership"])
    .default("hackathon"),
  issuer: z.string().trim().max(160).optional().default(""),
  achievedAt: z.string().trim().optional().default(""),
  description: z.string().trim().max(1500).optional().default(""),
});

export const passportSettingsSchema = z.object({
  passportPublic: z.boolean(),
  passportSlug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9-]+$/, "Slug may contain lowercase letters, numbers, and hyphens.")
    .min(3)
    .max(60),
  visibleSections: z.object({
    education: z.boolean(),
    skills: z.boolean(),
    projects: z.boolean(),
    certifications: z.boolean(),
    achievements: z.boolean(),
    internships: z.boolean(),
  }),
});

export const extractedDocumentPayloadSchema = z.object({
  studentName: z.string().nullable().optional(),
  institution: z.string().nullable().optional(),
  degree: z.string().nullable().optional(),
  skills: z.array(z.string()).default([]),
  certifications: z
    .array(
      z.object({
        title: z.string(),
        issuer: z.string().optional().default(""),
      })
    )
    .default([]),
  internships: z
    .array(
      z.object({
        companyName: z.string(),
        roleTitle: z.string(),
      })
    )
    .default([]),
  projects: z
    .array(
      z.object({
        title: z.string(),
        summary: z.string().optional().default(""),
      })
    )
    .default([]),
  achievements: z.array(z.string()).default([]),
});

export type ExtractedDocumentPayload = z.infer<typeof extractedDocumentPayloadSchema>;

/**
 * Compute deterministic profile completion percentage (0-100).
 */
export function calculateStudentProfileCompletion(input: {
  fullName?: string | null;
  institution?: string | null;
  degree?: string | null;
  graduationYear?: number | null;
  cgpa?: number | null;
  percentage?: number | null;
  headline?: string | null;
  githubOrLinkedin?: boolean;
  skillsCount: number;
  educationCount: number;
  projectsCount: number;
  documentsCount: number;
}): number {
  const checks = [
    Boolean(input.fullName?.trim()),
    Boolean(input.institution?.trim()),
    Boolean(input.degree?.trim()),
    Boolean(input.graduationYear),
    Boolean(input.cgpa !== null && input.cgpa !== undefined) ||
      Boolean(input.percentage !== null && input.percentage !== undefined),
    Boolean(input.headline?.trim()),
    Boolean(input.githubOrLinkedin),
    input.skillsCount > 0,
    input.educationCount > 0,
    input.projectsCount > 0,
    input.documentsCount > 0,
  ];
  const passed = checks.filter(Boolean).length;
  return Math.round((passed / checks.length) * 100);
}

/**
 * Formats an expiry countdown badge for consent-based document sharing permissions.
 */
export function formatShareExpiryCountdown(
  expiresAt: string | null,
  revokedAt: string | null,
  nowMs: number | null
): { label: string; tone: "neutral" | "success" | "warning" | "destructive" } {
  if (revokedAt) {
    return { label: "Revoked", tone: "neutral" };
  }
  if (!expiresAt) {
    return { label: "Active (No expiry)", tone: "success" };
  }

  const expiryMs = Date.parse(expiresAt);
  if (!Number.isFinite(expiryMs)) {
    return { label: "Active", tone: "success" };
  }

  if (nowMs === null) {
    return {
      label: `Expires ${new Date(expiryMs).toISOString().slice(0, 10)}`,
      tone: "success",
    };
  }

  const diffMs = expiryMs - nowMs;
  if (diffMs <= 0) {
    return { label: "Expired", tone: "destructive" };
  }

  const totalMinutes = Math.ceil(diffMs / 60_000);
  if (totalMinutes < 60) {
    return { label: `Expires in ${Math.max(1, totalMinutes)}m`, tone: "warning" };
  }

  const totalHours = Math.floor(diffMs / 3_600_000);
  const remMinutes = Math.floor((diffMs % 3_600_000) / 60_000);
  if (totalHours < 24) {
    return {
      label: `Expires in ${totalHours}h ${remMinutes}m`,
      tone: "warning",
    };
  }

  const days = Math.floor(diffMs / 86_400_000);
  const hours = Math.floor((diffMs % 86_400_000) / 3_600_000);
  return {
    label: `Expires in ${days}d ${hours}h`,
    tone: days <= 2 ? "warning" : "success",
  };
}

export const jobApplicationSchema = z.object({
  jobId: z.string().uuid("Valid job ID is required."),
  resumeDocumentId: z
    .string({ error: "Please select or upload a resume from your Academic Vault." })
    .uuid("Please select or upload a valid resume document."),
  supportingDocumentIds: z.array(z.string().uuid()).max(10).default([]),
  coverLetter: z
    .string({ error: "Cover letter is required." })
    .trim()
    .min(10, "Please write a short cover letter (at least 10 characters).")
    .max(4000, "Cover letter cannot exceed 4000 characters."),
});
