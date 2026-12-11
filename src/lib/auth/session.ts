import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { resolvePortalDestination, type AuthenticatedContext } from "@/lib/auth/redirects";
import type { AppRole, CompanyRole, ProfileRow } from "@/types/database";

/**
 * Check whether Supabase public environment variables are configured.
 */
export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
}

export interface AuthLookupOutcome {
  context: AuthenticatedContext | null;
  authUserExists: boolean;
  setupError: string | null;
}

/**
 * Load the authenticated user, profile, and active company memberships on the server,
 * returning explicit diagnostic info if the auth user exists but DB schema/profile is missing.
 */
export async function getAuthLookup(): Promise<AuthLookupOutcome> {
  if (!isSupabaseConfigured()) {
    return { context: null, authUserExists: false, setupError: null };
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { context: null, authUserExists: false, setupError: null };
  }

  const { data: initialProfile, error: profileErr } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  if (profileErr) {
    const isPermissionError =
      profileErr.code === "42501" ||
      profileErr.message.toLowerCase().includes("permission denied");
    return {
      context: null,
      authUserExists: true,
      setupError: isPermissionError
        ? `Database query failed (${profileErr.message}). PostgreSQL GRANT privileges for the authenticated role are missing (disabling RLS alone does not grant table access). Run supabase/migrations/0011_grants_and_permissions.sql or the updated supabase/consolidated_schema.sql in your Supabase SQL Editor.`
        : `Database query failed (${profileErr.message}). Ensure supabase/consolidated_schema.sql has been executed in your Supabase SQL Editor.`,
    };
  }

  let profileData = initialProfile;

  // If the auth user was created before triggers/schema existed, auto-provision their profile cleanly.
  if (!profileData) {
    if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
      return {
        context: null,
        authUserExists: true,
        setupError:
          "Profile row is missing and SUPABASE_SERVICE_ROLE_KEY is not configured to auto-provision it.",
      };
    }

    const admin = createSupabaseAdminClient();
    const requestedRole =
      user.user_metadata?.role === "recruiter" ? "recruiter" : "student";
    const fullName =
      typeof user.user_metadata?.full_name === "string"
        ? user.user_metadata.full_name
        : "";

    const { data: inserted, error: insErr } = await admin
      .from("profiles")
      .upsert(
        {
          id: user.id,
          email: user.email ?? "",
          full_name: fullName,
          role: requestedRole,
        },
        { onConflict: "id" }
      )
      .select("*")
      .single();

    if (insErr || !inserted) {
      return {
        context: null,
        authUserExists: true,
        setupError:
          insErr?.message ??
          "Could not initialize user profile. Verify supabase/consolidated_schema.sql is applied.",
      };
    }

    if (requestedRole === "student") {
      await admin
        .from("student_profiles")
        .upsert({ user_id: user.id }, { onConflict: "user_id" });
    }

    profileData = inserted;
  }

  const profile = profileData as ProfileRow;

  if (profile.role !== "recruiter") {
    return {
      context: {
        userId: user.id,
        email: user.email ?? profile.email,
        profile,
        memberships: [],
      },
      authUserExists: true,
      setupError: null,
    };
  }

  const { data: memberRows } = await supabase
    .from("company_members")
    .select(
      "id, company_id, user_id, role, is_active, invited_by, joined_at, created_at, updated_at, company:companies(id, name, slug, is_verified, verification_status, logo_url)"
    )
    .eq("user_id", user.id)
    .eq("is_active", true);

  const memberships = (memberRows ?? []).map((row) => {
    const companyRel = Array.isArray(row.company)
      ? row.company[0] ?? null
      : row.company ?? null;
    return {
      id: row.id as string,
      company_id: row.company_id as string,
      user_id: row.user_id as string,
      role: row.role as CompanyRole,
      is_active: row.is_active as boolean,
      invited_by: (row.invited_by as string | null) ?? null,
      joined_at: row.joined_at as string,
      created_at: row.created_at as string,
      updated_at: row.updated_at as string,
      company: companyRel,
    };
  });

  return {
    context: {
      userId: user.id,
      email: user.email ?? profile.email,
      profile,
      memberships,
    },
    authUserExists: true,
    setupError: null,
  };
}

/**
 * Load the authenticated user, profile, and active company memberships on the server.
 * Always verifies the user against Supabase Auth (`getUser()`), never trusting unverified cookies.
 */
export async function getAuthContext(): Promise<AuthenticatedContext | null> {
  const outcome = await getAuthLookup();
  return outcome.context;
}

/**
 * Require an authenticated user, redirecting to /sign-in if absent.
 */
export async function requireAuthenticatedContext(): Promise<AuthenticatedContext> {
  const outcome = await getAuthLookup();
  if (!outcome.context) {
    if (outcome.setupError) {
      redirect(`/sign-in?error=${encodeURIComponent(outcome.setupError)}`);
    }
    redirect("/sign-in");
  }
  return outcome.context;
}

/**
 * Require a specific portal role ('student' or 'recruiter') and completed onboarding.
 */
export async function requirePortalAccess(
  requiredRole: AppRole
): Promise<AuthenticatedContext> {
  const ctx = await requireAuthenticatedContext();

  if (ctx.profile.role !== requiredRole) {
    redirect(
      resolvePortalDestination(
        ctx.profile.role,
        ctx.profile.onboarding_completed,
        ctx.memberships.length > 0
      )
    );
  }

  if (requiredRole === "student" && !ctx.profile.onboarding_completed) {
    redirect("/onboarding/student");
  }

  if (
    requiredRole === "recruiter" &&
    (!ctx.profile.onboarding_completed || ctx.memberships.length === 0)
  ) {
    redirect("/onboarding/recruiter");
  }

  return ctx;
}

/**
 * Verify recruiter membership and optional company subroles for API/server operations.
 */
export function hasActiveCompanyAccess(
  ctx: AuthenticatedContext,
  companyId: string,
  allowedRoles?: CompanyRole[]
): boolean {
  if (ctx.profile.role !== "recruiter") return false;
  return ctx.memberships.some(
    (m) =>
      m.company_id === companyId &&
      m.is_active &&
      (!allowedRoles || allowedRoles.includes(m.role))
  );
}
