import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth/auth-shell";
import { SignUpForm } from "@/components/auth/sign-up-form";
import { getAuthContext } from "@/lib/auth/session";
import { resolvePortalDestination } from "@/lib/auth/redirects";

interface SignUpPageProps {
  searchParams: Promise<{ role?: string }>;
}

async function SignUpContent({ searchParams }: SignUpPageProps) {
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
  const defaultRole = params.role === "recruiter" ? "recruiter" : "student";

  return <SignUpForm defaultRole={defaultRole} />;
}

export default function SignUpPage({ searchParams }: SignUpPageProps) {
  return (
    <AuthShell
      title="Create your UniKate account"
      subtitle="Choose your role to get started with personalized learning or hiring"
      footer={
        <>
          Already have an account?{" "}
          <Link href="/sign-in" className="font-semibold text-[#2563EB] hover:underline">
            Sign in
          </Link>
        </>
      }
    >
      <Suspense fallback={<div className="h-72 animate-pulse rounded-lg bg-slate-100" />}>
        <SignUpContent searchParams={searchParams} />
      </Suspense>
    </AuthShell>
  );
}
