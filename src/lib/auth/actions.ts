"use server";

import crypto from "node:crypto";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { getAuthContext, isSupabaseConfigured } from "@/lib/auth/session";
import { resolvePortalDestination } from "@/lib/auth/redirects";
import {
  forgotPasswordSchema,
  normalizeSkillName,
  parseCommaSeparatedList,
  recruiterWorkspaceSchema,
  resetPasswordSchema,
  sanitizeRedirectPath,
  signInSchema,
  signUpSchema,
  studentOnboardingSchema,
} from "@/lib/auth/validation";
import type { AppRole } from "@/types/database";

export interface AuthActionState {
  error?: string;
  successMessage?: string;
}

function getAppOrigin(): string {
  return (process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
}

export async function signInAction(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  if (!isSupabaseConfigured()) {
    return {
      error:
        "Supabase environment variables are not configured yet. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local.",
    };
  }

  const parsed = signInSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid credentials." };
  }

  const nextPath = sanitizeRedirectPath(
    typeof formData.get("next") === "string" ? String(formData.get("next")) : null,
    ""
  );

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error || !data.user) {
    return { error: error?.message ?? "Unable to sign in with those credentials." };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, onboarding_completed")
    .eq("id", data.user.id)
    .maybeSingle();

  let hasMembership = false;
  if (profile?.role === "recruiter") {
    const { count } = await supabase
      .from("company_members")
      .select("id", { count: "exact", head: true })
      .eq("user_id", data.user.id)
      .eq("is_active", true);
    hasMembership = (count ?? 0) > 0;
  }

  const destination =
    nextPath ||
    resolvePortalDestination(
      (profile?.role as AppRole) ?? "student",
      Boolean(profile?.onboarding_completed),
      hasMembership
    );

  redirect(destination);
}

export async function signUpAction(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  if (!isSupabaseConfigured()) {
    return {
      error:
        "Supabase environment variables are not configured yet. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local.",
    };
  }

  const parsed = signUpSchema.safeParse({
    fullName: formData.get("fullName"),
    email: formData.get("email"),
    password: formData.get("password"),
    role: formData.get("role"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid registration details." };
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      emailRedirectTo: `${getAppOrigin()}/auth/callback`,
      data: {
        full_name: parsed.data.fullName,
        role: parsed.data.role,
      },
    },
  });

  if (error) {
    return { error: error.message };
  }

  // If email confirmations are disabled in Supabase, session is established immediately.
  if (data.session && data.user) {
    redirect(resolvePortalDestination(parsed.data.role, false, false));
  }

  return {
    successMessage: `Verification email sent to ${parsed.data.email}. Please check your inbox and verify your account before signing in.`,
  };
}

export async function forgotPasswordAction(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  if (!isSupabaseConfigured()) {
    return { error: "Supabase environment variables are not configured yet." };
  }

  const parsed = forgotPasswordSchema.safeParse({
    email: formData.get("email"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Enter a valid email." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${getAppOrigin()}/auth/callback?type=recovery`,
  });

  if (error) {
    return { error: error.message };
  }

  return {
    successMessage:
      "If an account exists for that email, a password reset link has been sent.",
  };
}

export async function resetPasswordAction(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  if (!isSupabaseConfigured()) {
    return { error: "Supabase environment variables are not configured yet." };
  }

  const parsed = resetPasswordSchema.safeParse({
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid password." };
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      error: "Your password reset session has expired. Please request a new reset link.",
    };
  }

  const { error } = await supabase.auth.updateUser({
    password: parsed.data.password,
  });

  if (error) {
    return { error: error.message };
  }

  redirect("/onboarding");
}

export async function signOutAction(): Promise<void> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    await supabase.auth.signOut();
  }
  redirect("/sign-in");
}

export async function completeStudentOnboardingAction(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  const ctx = await getAuthContext();
  if (!ctx) {
    redirect("/sign-in");
  }
  if (ctx.profile.role !== "student") {
    redirect("/onboarding/recruiter");
  }

  const semRaw = String(formData.get("currentSemester") ?? "").trim();
  const gradRaw = String(formData.get("graduationYear") ?? "").trim();
  const cgpaRaw = String(formData.get("cgpa") ?? "").trim();

  const parsed = studentOnboardingSchema.safeParse({
    fullName: formData.get("fullName"),
    institution: formData.get("institution") ?? "",
    university: formData.get("university") ?? "",
    degree: formData.get("degree") ?? "",
    specialization: formData.get("specialization") ?? "",
    currentSemester: semRaw ? Number(semRaw) : null,
    graduationYear: gradRaw ? Number(gradRaw) : null,
    cgpa: cgpaRaw ? Number(cgpaRaw) : null,
    technicalSkills: parseCommaSeparatedList(
      String(formData.get("technicalSkills") ?? "")
    ),
    softSkills: parseCommaSeparatedList(String(formData.get("softSkills") ?? "")),
    careerInterests: parseCommaSeparatedList(
      String(formData.get("careerInterests") ?? "")
    ),
    preferredRoles: parseCommaSeparatedList(
      String(formData.get("preferredRoles") ?? "")
    ),
    preferredLocations: parseCommaSeparatedList(
      String(formData.get("preferredLocations") ?? "")
    ),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Please review your inputs." };
  }

  const d = parsed.data;
  const completedChecks = [
    Boolean(d.fullName),
    Boolean(d.institution),
    Boolean(d.degree),
    Boolean(d.graduationYear),
    d.technicalSkills.length > 0,
    d.careerInterests.length > 0,
    d.preferredRoles.length > 0,
  ];
  const completionScore = Math.round(
    (completedChecks.filter(Boolean).length / completedChecks.length) * 100
  );

  const supabase = await createSupabaseServerClient();

  const { error: profileError } = await supabase
    .from("profiles")
    .update({
      full_name: d.fullName,
      onboarding_completed: true,
    })
    .eq("id", ctx.userId);

  if (profileError) {
    return { error: profileError.message };
  }

  const { error: studentError } = await supabase
    .from("student_profiles")
    .upsert(
      {
        user_id: ctx.userId,
        institution: d.institution || null,
        university: d.university || null,
        degree: d.degree || null,
        specialization: d.specialization || null,
        current_semester: d.currentSemester,
        graduation_year: d.graduationYear,
        cgpa: d.cgpa,
        soft_skills: d.softSkills,
        career_interests: d.careerInterests,
        preferred_roles: d.preferredRoles,
        preferred_locations: d.preferredLocations,
        profile_completion_score: completionScore,
      },
      { onConflict: "user_id" }
    );

  if (studentError) {
    return { error: studentError.message };
  }

  if (d.technicalSkills.length > 0) {
    const skillRows = d.technicalSkills.map((skillName) => ({
      student_id: ctx.userId,
      skill_name: skillName,
      normalized_name: normalizeSkillName(skillName),
      category: "technical",
      proficiency_level: "intermediate",
      source: "manual",
    }));

    const { error: skillsError } = await supabase
      .from("student_skills")
      .upsert(skillRows, { onConflict: "student_id,normalized_name" });

    if (skillsError) {
      return { error: skillsError.message };
    }
  }

  redirect("/student");
}

export async function skipStudentOnboardingAction(): Promise<void> {
  const ctx = await getAuthContext();
  if (!ctx) {
    redirect("/sign-in");
  }
  if (ctx.profile.role !== "student") {
    redirect("/onboarding/recruiter");
  }

  const supabase = await createSupabaseServerClient();
  await supabase
    .from("profiles")
    .update({ onboarding_completed: true })
    .eq("id", ctx.userId);

  redirect("/student");
}

export async function createCompanyWorkspaceAction(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  const ctx = await getAuthContext();
  if (!ctx) {
    redirect("/sign-in");
  }
  if (ctx.profile.role !== "recruiter") {
    redirect("/student");
  }

  const parsed = recruiterWorkspaceSchema.safeParse({
    companyName: formData.get("companyName"),
    slug: formData.get("slug"),
    industry: formData.get("industry") ?? "",
    website: formData.get("website") ?? "",
    companySize: formData.get("companySize") ?? "",
    headquarters: formData.get("headquarters") ?? "",
    contactEmail: formData.get("contactEmail") ?? "",
    description: formData.get("description") ?? "",
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid company workspace details." };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.rpc("create_company_workspace", {
    p_name: parsed.data.companyName,
    p_slug: parsed.data.slug,
    p_industry: parsed.data.industry || null,
    p_website: parsed.data.website || null,
    p_description: parsed.data.description || null,
    p_company_size: parsed.data.companySize || null,
    p_headquarters: parsed.data.headquarters || null,
    p_contact_email: parsed.data.contactEmail || null,
  });

  if (error) {
    if (error.message.toLowerCase().includes("duplicate") || error.code === "23505") {
      return {
        error: "That workspace URL slug is already taken. Please choose another slug.",
      };
    }
    return { error: error.message };
  }

  redirect("/recruiter");
}

export async function acceptCompanyInvitationAction(
  _prevState: AuthActionState,
  formData: FormData
): Promise<AuthActionState> {
  const ctx = await getAuthContext();
  if (!ctx) {
    redirect("/sign-in");
  }
  if (ctx.profile.role !== "recruiter") {
    redirect("/student");
  }

  const rawToken = String(formData.get("token") ?? "").trim();
  if (!rawToken) {
    return { error: "Invitation token is required." };
  }

  const tokenHash = crypto.createHash("sha256").update(rawToken).digest("hex");
  const admin = createSupabaseAdminClient();

  const { data: invite, error: fetchError } = await admin
    .from("company_invitations")
    .select("*")
    .eq("token_hash", tokenHash)
    .maybeSingle();

  if (fetchError || !invite) {
    return { error: "Invitation token was not found or is invalid." };
  }

  if (invite.status !== "pending") {
    return { error: `This invitation is already ${invite.status}.` };
  }

  if (new Date(invite.expires_at as string).getTime() < Date.now()) {
    return { error: "This invitation has expired." };
  }

  if (
    String(invite.email).trim().toLowerCase() !== ctx.email.trim().toLowerCase()
  ) {
    return {
      error: "This invitation was issued to a different email address.",
    };
  }

  const { error: memberError } = await admin.from("company_members").upsert(
    {
      company_id: invite.company_id,
      user_id: ctx.userId,
      role: invite.role,
      is_active: true,
      invited_by: invite.invited_by,
    },
    { onConflict: "company_id,user_id" }
  );

  if (memberError) {
    return { error: memberError.message };
  }

  await admin
    .from("company_invitations")
    .update({
      status: "accepted",
      accepted_by: ctx.userId,
      accepted_at: new Date().toISOString(),
    })
    .eq("id", invite.id);

  await admin
    .from("profiles")
    .update({ onboarding_completed: true })
    .eq("id", ctx.userId);

  redirect("/recruiter");
}
