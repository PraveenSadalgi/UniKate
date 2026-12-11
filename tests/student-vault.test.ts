import { describe, expect, it } from "vitest";
import {
  calculateStudentProfileCompletion,
  DOCUMENT_CATEGORIES,
  extractedDocumentPayloadSchema,
  MAX_ACADEMIC_FILE_BYTES,
  MAX_RESUME_FILE_BYTES,
  passportSettingsSchema,
  resolveBucketForCategory,
  sanitizeStorageFileName,
  validateVaultFile,
} from "@/lib/validation/student";

describe("Phase 5 student profile & document vault validation", () => {
  it("supports all 13 required document categories", () => {
    expect(DOCUMENT_CATEGORIES).toHaveLength(13);
    expect(resolveBucketForCategory("resume")).toBe("resumes");
    expect(resolveBucketForCategory("degree_certificate")).toBe(
      "academic-documents"
    );
  });

  it("enforces MIME type and size boundaries on vault uploads", () => {
    expect(
      validateVaultFile("resume", "application/pdf", 1024 * 1024)
    ).toEqual({ valid: true, bucket: "resumes" });

    expect(
      validateVaultFile(
        "resume",
        "application/pdf",
        MAX_RESUME_FILE_BYTES + 1
      ).valid
    ).toBe(false);

    expect(
      validateVaultFile("tenth_marksheet", "image/png", 500_000)
    ).toEqual({ valid: true, bucket: "academic-documents" });

    expect(
      validateVaultFile(
        "tenth_marksheet",
        "application/javascript",
        1024
      ).valid
    ).toBe(false);

    expect(
      validateVaultFile(
        "degree_certificate",
        "application/pdf",
        MAX_ACADEMIC_FILE_BYTES + 1
      ).valid
    ).toBe(false);

    expect(
      validateVaultFile("resume", "application/pdf", 0).valid
    ).toBe(false);
  });

  it("sanitizes filenames against path traversal and special chars", () => {
    const clean = sanitizeStorageFileName("../../etc/passwd?token=1.pdf");
    expect(clean).not.toContain("/");
    expect(clean).not.toContain("\\");
    expect(clean).not.toContain("?");
  });

  it("computes deterministic profile completion scores", () => {
    expect(
      calculateStudentProfileCompletion({
        fullName: "Aarav",
        skillsCount: 0,
        educationCount: 0,
        projectsCount: 0,
        documentsCount: 0,
      })
    ).toBe(9);

    expect(
      calculateStudentProfileCompletion({
        fullName: "Aarav",
        institution: "RVCE",
        degree: "B.E.",
        graduationYear: 2027,
        cgpa: 8.8,
        headline: "Full-Stack Student",
        githubOrLinkedin: true,
        skillsCount: 5,
        educationCount: 2,
        projectsCount: 2,
        documentsCount: 1,
      })
    ).toBe(100);
  });

  it("validates Career Passport settings and AI extraction payloads", () => {
    expect(
      passportSettingsSchema.safeParse({
        passportPublic: true,
        passportSlug: "aarav-sharma-2027",
        visibleSections: {
          education: true,
          skills: true,
          projects: true,
          certifications: true,
          achievements: false,
          internships: true,
        },
      }).success
    ).toBe(true);

    expect(
      passportSettingsSchema.safeParse({
        passportPublic: true,
        passportSlug: "bad slug!",
        visibleSections: {
          education: true,
          skills: true,
          projects: true,
          certifications: true,
          achievements: true,
          internships: true,
        },
      }).success
    ).toBe(false);

    expect(
      extractedDocumentPayloadSchema.safeParse({
        studentName: "Aarav Sharma",
        institution: "RVCE",
        degree: "B.E.",
        skills: ["TypeScript", "Docker"],
        certifications: [{ title: "AWS Cloud Practitioner", issuer: "AWS" }],
        internships: [],
        projects: [{ title: "UniKate", summary: "Education-to-employment app" }],
        achievements: ["Hackathon Winner"],
      }).success
    ).toBe(true);
  });
});
