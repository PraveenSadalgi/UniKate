import type { AppRole, CompanyMemberRow, CompanyRow, ProfileRow } from "@/types/database";

export interface AuthenticatedContext {
  userId: string;
  email: string;
  profile: ProfileRow;
  memberships: Array<
    CompanyMemberRow & {
      company: Pick<
        CompanyRow,
        "id" | "name" | "slug" | "is_verified" | "verification_status" | "logo_url"
      > | null;
    }
  >;
}

/**
 * Compute the canonical post-authentication destination for a signed-in user
 * based on their portal role and onboarding completion state.
 */
export function resolvePortalDestination(
  role: AppRole,
  onboardingCompleted: boolean,
  hasActiveCompanyMembership = false
): string {
  if (role === "recruiter") {
    if (!onboardingCompleted || !hasActiveCompanyMembership) {
      return "/onboarding/recruiter";
    }
    return "/recruiter";
  }

  if (!onboardingCompleted) {
    return "/onboarding/student";
  }
  return "/student";
}
