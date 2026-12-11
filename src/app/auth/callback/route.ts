import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { sanitizeRedirectPath } from "@/lib/auth/validation";
import { resolvePortalDestination } from "@/lib/auth/redirects";
import { isSupabaseConfigured } from "@/lib/auth/session";
import type { AppRole } from "@/types/database";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const type = searchParams.get("type");
  const next = sanitizeRedirectPath(searchParams.get("next"), "");

  if (!isSupabaseConfigured()) {
    return NextResponse.redirect(`${origin}/sign-in?error=supabase_not_configured`);
  }

  if (!code) {
    return NextResponse.redirect(`${origin}/sign-in?error=missing_auth_code`);
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);

  if (error) {
    return NextResponse.redirect(
      `${origin}/sign-in?error=${encodeURIComponent(error.message)}`
    );
  }

  if (type === "recovery") {
    return NextResponse.redirect(`${origin}/reset-password`);
  }

  if (next) {
    return NextResponse.redirect(`${origin}${next}`);
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.redirect(`${origin}/sign-in`);
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, onboarding_completed")
    .eq("id", user.id)
    .maybeSingle();

  let hasMembership = false;
  if (profile?.role === "recruiter") {
    const { count } = await supabase
      .from("company_members")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .eq("is_active", true);
    hasMembership = (count ?? 0) > 0;
  }

  const destination = resolvePortalDestination(
    (profile?.role as AppRole) ?? "student",
    Boolean(profile?.onboarding_completed),
    hasMembership
  );

  return NextResponse.redirect(`${origin}${destination}`);
}
