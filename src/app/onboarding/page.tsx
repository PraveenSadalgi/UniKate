import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getAuthLookup } from "@/lib/auth/session";
import { resolvePortalDestination } from "@/lib/auth/redirects";
import { signOutAction } from "@/lib/auth/actions";

async function OnboardingRedirector() {
  const outcome = await getAuthLookup();

  if (outcome.setupError) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#F8FAFC] px-4">
        <div className="w-full max-w-lg space-y-4 rounded-2xl border border-red-200 bg-white p-8 shadow-sm">
          <h1 className="text-lg font-bold text-[#0F172A]">
            Database Setup Required
          </h1>
          <p className="text-sm text-red-700">{outcome.setupError}</p>
          <p className="text-xs text-slate-600">
            Open your Supabase SQL Editor and run{" "}
            <code className="rounded bg-slate-100 px-1 py-0.5">
              supabase/migrations/0011_grants_and_permissions.sql
            </code>{" "}
            (or the updated{" "}
            <code className="rounded bg-slate-100 px-1 py-0.5">
              supabase/consolidated_schema.sql
            </code>
            ), then refresh this page.
          </p>
          <form action={signOutAction}>
            <button
              type="submit"
              className="rounded-lg bg-[#B45309] px-4 py-2 text-sm font-semibold text-white hover:bg-amber-800"
            >
              Sign out &amp; return to Sign In
            </button>
          </form>
        </div>
      </main>
    );
  }

  if (!outcome.context) {
    redirect("/sign-in");
  }

  redirect(
    resolvePortalDestination(
      outcome.context.profile.role,
      outcome.context.profile.onboarding_completed,
      outcome.context.memberships.length > 0
    )
  );
  return null;
}

export default function OnboardingIndexPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] px-4">
          <div className="rounded-xl border border-[#E2E8F0] bg-white px-6 py-4 text-sm font-medium text-[#0F172A] shadow-xs">
            Loading your UniKate workspace...
          </div>
        </div>
      }
    >
      <OnboardingRedirector />
    </Suspense>
  );
}
