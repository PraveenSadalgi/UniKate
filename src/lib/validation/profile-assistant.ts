import { z } from "zod";
import { normalizeSkillName } from "@/lib/auth/validation";

export const profileAssistantMessageSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().trim().min(1).max(3000),
});

export type ProfileAssistantMessage = z.infer<typeof profileAssistantMessageSchema>;

const safeOptionalString = (maxLen: number) =>
  z
    .union([z.string(), z.null(), z.undefined()])
    .optional()
    .transform((val) => {
      if (typeof val !== "string") return null;
      const trimmed = val.trim();
      return trimmed ? trimmed.slice(0, maxLen) : null;
    });

const safeOptionalUrl = z
  .union([z.string(), z.null(), z.undefined()])
  .optional()
  .transform((val) => {
    if (typeof val !== "string") return null;
    const trimmed = val.trim();
    if (!trimmed) return null;
    const withProtocol = /^https?:\/\//i.test(trimmed)
      ? trimmed
      : trimmed.includes(".") && !trimmed.includes(" ")
        ? `https://${trimmed}`
        : trimmed;
    return /^https?:\/\/.+/.test(withProtocol) ? withProtocol.slice(0, 300) : null;
  });

const safeBoundedInt = (min: number, max: number) =>
  z
    .union([z.number(), z.string(), z.null(), z.undefined()])
    .optional()
    .transform((val) => {
      if (val === null || val === undefined || val === "") return null;
      const num = typeof val === "number" ? val : Number(val);
      if (!Number.isFinite(num)) return null;
      const rounded = Math.round(num);
      if (rounded < min || rounded > max) return null;
      return rounded;
    });

const safeBoundedFloat = (min: number, max: number) =>
  z
    .union([z.number(), z.string(), z.null(), z.undefined()])
    .optional()
    .transform((val) => {
      if (val === null || val === undefined || val === "") return null;
      const num = typeof val === "number" ? val : Number(val);
      if (!Number.isFinite(num) || num < min || num > max) return null;
      return Math.round(num * 100) / 100;
    });

const safeStringList = (maxItems: number, maxItemLen = 80) =>
  z
    .array(z.string())
    .optional()
    .default([])
    .transform((items) =>
      items
        .map((item) => item.trim().slice(0, maxItemLen))
        .filter((item) => item.length > 0)
        .slice(0, maxItems)
    );

export const aiTechnicalSkillSchema = z.object({
  skillName: z.string().trim().min(1).max(80),
  category: z.enum(["technical", "soft", "tool", "domain"]).catch("technical"),
  proficiencyLevel: z
    .enum(["beginner", "intermediate", "advanced"])
    .catch("intermediate"),
});

export const aiProjectDraftSchema = z.object({
  title: z.string().trim().min(2).max(160),
  summary: z.string().trim().max(2000).optional().default(""),
  techStack: safeStringList(25, 60),
});

export const aiInternshipDraftSchema = z.object({
  companyName: z.string().trim().min(2).max(160),
  roleTitle: z.string().trim().min(2).max(120),
  startDate: z.string().trim().max(40).optional().default(""),
  endDate: z.string().trim().max(40).optional().default(""),
  isCurrent: z.boolean().optional().default(false),
  description: z.string().trim().max(2000).optional().default(""),
  skillsUsed: safeStringList(25, 60),
});

export const aiCertificationDraftSchema = z.object({
  title: z.string().trim().min(2).max(160),
  issuingOrganization: z.string().trim().max(160).optional().default(""),
  issueDate: z.string().trim().max(40).optional().default(""),
});

export const aiAchievementDraftSchema = z.object({
  title: z.string().trim().min(2).max(160),
  category: z
    .enum(["hackathon", "competition", "award", "publication", "leadership"])
    .catch("award"),
  issuer: z.string().trim().max(160).optional().default(""),
  description: z.string().trim().max(1500).optional().default(""),
});

export const aiProfileDraftSchema = z.object({
  fullName: safeOptionalString(120),
  phone: safeOptionalString(30),
  headline: safeOptionalString(180),
  bio: safeOptionalString(2000),
  institution: safeOptionalString(180),
  university: safeOptionalString(180),
  degree: safeOptionalString(120),
  specialization: safeOptionalString(120),
  currentSemester: safeBoundedInt(1, 16),
  graduationYear: safeBoundedInt(1990, 2100),
  cgpa: safeBoundedFloat(0, 10),
  percentage: safeBoundedFloat(0, 100),
  githubUrl: safeOptionalUrl,
  linkedinUrl: safeOptionalUrl,
  portfolioUrl: safeOptionalUrl,
  softSkills: safeStringList(30, 80),
  careerInterests: safeStringList(30, 80),
  preferredRoles: safeStringList(20, 80),
  preferredLocations: safeStringList(20, 80),
  technicalSkills: z.array(aiTechnicalSkillSchema).max(40).optional().default([]),
  projects: z.array(aiProjectDraftSchema).max(15).optional().default([]),
  internships: z.array(aiInternshipDraftSchema).max(15).optional().default([]),
  certifications: z.array(aiCertificationDraftSchema).max(20).optional().default([]),
  achievements: z.array(aiAchievementDraftSchema).max(20).optional().default([]),
});

export type AiProfileDraft = z.infer<typeof aiProfileDraftSchema>;

export const EMPTY_AI_PROFILE_DRAFT: AiProfileDraft = {
  fullName: null,
  phone: null,
  headline: null,
  bio: null,
  institution: null,
  university: null,
  degree: null,
  specialization: null,
  currentSemester: null,
  graduationYear: null,
  cgpa: null,
  percentage: null,
  githubUrl: null,
  linkedinUrl: null,
  portfolioUrl: null,
  softSkills: [],
  careerInterests: [],
  preferredRoles: [],
  preferredLocations: [],
  technicalSkills: [],
  projects: [],
  internships: [],
  certifications: [],
  achievements: [],
};

export const aiProfileTurnRequestSchema = z.object({
  messages: z.array(profileAssistantMessageSchema).min(1).max(30),
  currentDraft: aiProfileDraftSchema.optional().default(EMPTY_AI_PROFILE_DRAFT),
});

export const aiProfileGeminiResponseSchema = z.object({
  assistantReply: z.string().trim().min(1).max(1500),
  nextTopic: z.string().trim().max(80).optional().default("general"),
  isComplete: z.boolean().optional().default(false),
  extractedPatch: aiProfileDraftSchema.optional().default(EMPTY_AI_PROFILE_DRAFT),
});

export const aiProfileSaveRequestSchema = z.object({
  draft: aiProfileDraftSchema,
});

function dedupeStrings(existing: string[], incoming: string[], max: number): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const raw of [...existing, ...incoming]) {
    const clean = raw.trim();
    const key = clean.toLowerCase();
    if (!clean || seen.has(key)) continue;
    seen.add(key);
    result.push(clean);
    if (result.length >= max) break;
  }
  return result;
}

function dedupeByKey<T>(
  existing: T[],
  incoming: T[],
  keyFn: (item: T) => string,
  max: number
): T[] {
  const map = new Map<string, T>();
  for (const item of existing) {
    const key = keyFn(item);
    if (key) map.set(key, item);
  }
  for (const item of incoming) {
    const key = keyFn(item);
    if (!key) continue;
    map.set(key, item);
  }
  return Array.from(map.values()).slice(0, max);
}

/**
 * Deterministically merges an incremental AI extraction patch into the student's current profile draft.
 */
export function mergeExtractedProfileDraft(
  base: AiProfileDraft,
  patch: Partial<AiProfileDraft>
): AiProfileDraft {
  return {
    fullName: patch.fullName ?? base.fullName,
    phone: patch.phone ?? base.phone,
    headline: patch.headline ?? base.headline,
    bio: patch.bio ?? base.bio,
    institution: patch.institution ?? base.institution,
    university: patch.university ?? base.university,
    degree: patch.degree ?? base.degree,
    specialization: patch.specialization ?? base.specialization,
    currentSemester: patch.currentSemester ?? base.currentSemester,
    graduationYear: patch.graduationYear ?? base.graduationYear,
    cgpa: patch.cgpa ?? base.cgpa,
    percentage: patch.percentage ?? base.percentage,
    githubUrl: patch.githubUrl ?? base.githubUrl,
    linkedinUrl: patch.linkedinUrl ?? base.linkedinUrl,
    portfolioUrl: patch.portfolioUrl ?? base.portfolioUrl,
    softSkills: dedupeStrings(base.softSkills, patch.softSkills ?? [], 30),
    careerInterests: dedupeStrings(base.careerInterests, patch.careerInterests ?? [], 30),
    preferredRoles: dedupeStrings(base.preferredRoles, patch.preferredRoles ?? [], 20),
    preferredLocations: dedupeStrings(
      base.preferredLocations,
      patch.preferredLocations ?? [],
      20
    ),
    technicalSkills: dedupeByKey(
      base.technicalSkills,
      patch.technicalSkills ?? [],
      (s) => normalizeSkillName(s.skillName),
      40
    ),
    projects: dedupeByKey(
      base.projects,
      patch.projects ?? [],
      (p) => p.title.trim().toLowerCase(),
      15
    ),
    internships: dedupeByKey(
      base.internships,
      patch.internships ?? [],
      (i) => `${i.companyName.trim().toLowerCase()}::${i.roleTitle.trim().toLowerCase()}`,
      15
    ),
    certifications: dedupeByKey(
      base.certifications,
      patch.certifications ?? [],
      (c) => c.title.trim().toLowerCase(),
      20
    ),
    achievements: dedupeByKey(
      base.achievements,
      patch.achievements ?? [],
      (a) => a.title.trim().toLowerCase(),
      20
    ),
  };
}

export function countCapturedProfileItems(draft: AiProfileDraft): number {
  const scalarFields = [
    draft.fullName,
    draft.phone,
    draft.headline,
    draft.bio,
    draft.institution,
    draft.university,
    draft.degree,
    draft.specialization,
    draft.currentSemester,
    draft.graduationYear,
    draft.cgpa,
    draft.percentage,
    draft.githubUrl,
    draft.linkedinUrl,
    draft.portfolioUrl,
  ].filter((v) => v !== null && v !== undefined && String(v).trim() !== "").length;

  return (
    scalarFields +
    draft.technicalSkills.length +
    draft.softSkills.length +
    draft.careerInterests.length +
    draft.preferredRoles.length +
    draft.preferredLocations.length +
    draft.projects.length +
    draft.internships.length +
    draft.certifications.length +
    draft.achievements.length
  );
}
