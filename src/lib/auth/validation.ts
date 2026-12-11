import { z } from "zod";

export const signInSchema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
  password: z.string().min(1, "Password is required."),
});

export const signUpSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Full name must be at least 2 characters.")
    .max(120, "Full name is too long."),
  email: z.string().trim().email("Enter a valid email address."),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .max(128, "Password is too long."),
  role: z.enum(["student", "recruiter"]),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
});

export const resetPasswordSchema = z
  .object({
    password: z
      .string()
      .min(8, "Password must be at least 8 characters.")
      .max(128, "Password is too long."),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export const studentOnboardingSchema = z.object({
  fullName: z.string().trim().min(2, "Full name is required.").max(120),
  institution: z.string().trim().max(180).optional().default(""),
  university: z.string().trim().max(180).optional().default(""),
  degree: z.string().trim().max(120).optional().default(""),
  specialization: z.string().trim().max(120).optional().default(""),
  currentSemester: z
    .union([z.number().int().min(1).max(16), z.nan(), z.null()])
    .optional()
    .transform((v) => (typeof v === "number" && !Number.isNaN(v) ? v : null)),
  graduationYear: z
    .union([z.number().int().min(1990).max(2100), z.nan(), z.null()])
    .optional()
    .transform((v) => (typeof v === "number" && !Number.isNaN(v) ? v : null)),
  cgpa: z
    .union([z.number().min(0).max(10), z.nan(), z.null()])
    .optional()
    .transform((v) => (typeof v === "number" && !Number.isNaN(v) ? v : null)),
  technicalSkills: z.array(z.string().trim().min(1)).max(50).default([]),
  softSkills: z.array(z.string().trim().min(1)).max(30).default([]),
  careerInterests: z.array(z.string().trim().min(1)).max(30).default([]),
  preferredRoles: z.array(z.string().trim().min(1)).max(20).default([]),
  preferredLocations: z.array(z.string().trim().min(1)).max(20).default([]),
});

export const recruiterWorkspaceSchema = z.object({
  companyName: z
    .string()
    .trim()
    .min(2, "Company name must be at least 2 characters.")
    .max(160),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      "Workspace URL slug must contain lowercase letters, numbers, and hyphens only."
    )
    .min(2)
    .max(80),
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
  description: z.string().trim().max(2000).optional().default(""),
});

/**
 * Normalize comma-separated text input into deduplicated, non-empty strings.
 */
export function parseCommaSeparatedList(raw: string): string[] {
  const seen = new Set<string>();
  const items: string[] = [];
  for (const part of raw.split(",")) {
    const trimmed = part.trim();
    const key = trimmed.toLowerCase();
    if (trimmed && !seen.has(key)) {
      seen.add(key);
      items.push(trimmed);
    }
  }
  return items;
}

/**
 * Normalize a skill name for deterministic matching and deduplication.
 */
export function normalizeSkillName(skill: string): string {
  return skill
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

/**
 * Slugify a company name into a safe URL identifier.
 */
export function slugifyCompanyName(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 70);
}

/**
 * Sanitize post-auth redirect paths to prevent open redirect vulnerabilities.
 * Only permits same-origin relative paths starting with a single '/'.
 */
export function sanitizeRedirectPath(
  nextPath: string | null | undefined,
  fallback = "/"
): string {
  if (!nextPath) return fallback;
  const trimmed = nextPath.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.startsWith("/\\")) {
    return fallback;
  }
  return trimmed;
}
