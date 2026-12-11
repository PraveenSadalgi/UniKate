import { describe, expect, it } from "vitest";
import {
  normalizeSkillName,
  parseCommaSeparatedList,
  recruiterWorkspaceSchema,
  resetPasswordSchema,
  sanitizeRedirectPath,
  signUpSchema,
  slugifyCompanyName,
  studentOnboardingSchema,
} from "@/lib/auth/validation";
import { resolvePortalDestination, type AuthenticatedContext } from "@/lib/auth/redirects";
import { hasActiveCompanyAccess } from "@/lib/auth/session";

describe("Phase 3 auth validation & security helpers", () => {
  it("validates sign-up payloads and rejects unsupported roles", () => {
    const ok = signUpSchema.safeParse({
      fullName: "Aarav Sharma",
      email: "aarav@college.edu",
      password: "Password123!",
      role: "student",
    });
    expect(ok.success).toBe(true);

    const escalated = signUpSchema.safeParse({
      fullName: "Bad Actor",
      email: "bad@example.com",
      password: "Password123!",
      role: "company_owner",
    });
    expect(escalated.success).toBe(false);
  });

  it("enforces matching passwords on resetPasswordSchema", () => {
    const mismatch = resetPasswordSchema.safeParse({
      password: "Password123!",
      confirmPassword: "DifferentPassword!",
    });
    expect(mismatch.success).toBe(false);
  });

  it("sanitizes post-auth redirect paths against open redirects", () => {
    expect(sanitizeRedirectPath("/student/vault?tab=resumes")).toBe(
      "/student/vault?tab=resumes"
    );
    expect(sanitizeRedirectPath("https://evil.example/phish", "/")).toBe("/");
    expect(sanitizeRedirectPath("//evil.example", "/")).toBe("/");
    expect(sanitizeRedirectPath("/\\evil.example", "/")).toBe("/");
    expect(sanitizeRedirectPath(undefined, "/sign-in")).toBe("/sign-in");
  });

  it("resolves portal destinations cleanly by role and onboarding state", () => {
    expect(resolvePortalDestination("student", false)).toBe("/onboarding/student");
    expect(resolvePortalDestination("student", true)).toBe("/student");
    expect(resolvePortalDestination("recruiter", false, false)).toBe(
      "/onboarding/recruiter"
    );
    expect(resolvePortalDestination("recruiter", true, false)).toBe(
      "/onboarding/recruiter"
    );
    expect(resolvePortalDestination("recruiter", true, true)).toBe("/recruiter");
  });

  it("parses deduplicated skill lists and slugifies company names", () => {
    expect(parseCommaSeparatedList("React, react, TypeScript, , Node.js")).toEqual([
      "React",
      "TypeScript",
      "Node.js",
    ]);
    expect(normalizeSkillName("  Node.js   Runtime ")).toBe("node.js runtime");
    expect(slugifyCompanyName("Acme Robotics Pvt. Ltd.")).toBe(
      "acme-robotics-pvt-ltd"
    );
  });

  it("validates student onboarding and recruiter workspace schemas", () => {
    const studentResult = studentOnboardingSchema.safeParse({
      fullName: "Priya Nair",
      institution: "NIT Surathkal",
      degree: "B.Tech",
      currentSemester: 6,
      graduationYear: 2027,
      cgpa: 8.9,
      technicalSkills: ["TypeScript", "PostgreSQL"],
    });
    expect(studentResult.success).toBe(true);

    const workspaceResult = recruiterWorkspaceSchema.safeParse({
      companyName: "UniKate Labs",
      slug: "unikate-labs",
      website: "https://unikate.example",
    });
    expect(workspaceResult.success).toBe(true);

    const badSlug = recruiterWorkspaceSchema.safeParse({
      companyName: "UniKate Labs",
      slug: "Bad Slug!",
    });
    expect(badSlug.success).toBe(false);
  });

  it("enforces company isolation and subrole authorization", () => {
    const recruiterCtx: AuthenticatedContext = {
      userId: "user-1",
      email: "hm@company.com",
      profile: {
        id: "user-1",
        email: "hm@company.com",
        full_name: "Hiring Manager",
        role: "recruiter",
        avatar_url: null,
        phone: null,
        onboarding_completed: true,
        created_at: "2026-01-01T00:00:00Z",
        updated_at: "2026-01-01T00:00:00Z",
      },
      memberships: [
        {
          id: "mem-1",
          company_id: "comp-1",
          user_id: "user-1",
          role: "hiring_manager",
          is_active: true,
          invited_by: null,
          joined_at: "2026-01-01T00:00:00Z",
          created_at: "2026-01-01T00:00:00Z",
          updated_at: "2026-01-01T00:00:00Z",
          company: null,
        },
      ],
    };

    expect(hasActiveCompanyAccess(recruiterCtx, "comp-1")).toBe(true);
    expect(
      hasActiveCompanyAccess(recruiterCtx, "comp-1", ["company_owner"])
    ).toBe(false);
    expect(
      hasActiveCompanyAccess(recruiterCtx, "comp-1", [
        "company_owner",
        "hiring_manager",
      ])
    ).toBe(true);
    expect(hasActiveCompanyAccess(recruiterCtx, "comp-other")).toBe(false);
  });
});
