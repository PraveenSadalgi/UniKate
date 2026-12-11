import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth/auth-shell";
import { SignInForm } from "@/components/auth/sign-in-form";
import { getAuthContext } from "@/lib/auth/session";
import { resolvePortalDestination } from "@/lib/auth/redirects";
import { sanitizeRedirectPath } from "@/lib/auth/validation";

interface SignInPageProps {
  searchParams: Promise<{ next?: string; error?: string }>;
}

async function SignInContent({ searchParams }: SignInPageProps) {
  const ctx = await getAuthContext();
  if (ctx) {
    redirect(
      resolvePortalDestination(
        ctx.profile.role,
        ctx.profile.onboarding_completed,
        ctx.memberships.length > 0
      )
    );
  }

  const params = await searchParams;
  const nextPath = sanitizeRedirectPath(params.next, "");
  const initialError =
    params.error === "supabase_not_configured"
      ? "Supabase credentials are not configured in .env.local yet."
      : params.error;

  return <SignInForm nextPath={nextPath || undefined} initialError={initialError} />;
}

export default function SignInPage({ searchParams }: SignInPageProps) {
  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to access your UniKate Student or Recruiter portal"
      footer={
        <>
          New to UniKate?{" "}
          <Link href="/sign-up" className="font-semibold text-[#2563EB] hover:underline">
            Create an account
          </Link>
        </>
      }
    >
      <Suspense fallback={<div className="h-52 animate-pulse rounded-lg bg-slate-100" />}>
        <SignInContent searchParams={searchParams} />
      </Suspense>
    </AuthShell>
  );
}
