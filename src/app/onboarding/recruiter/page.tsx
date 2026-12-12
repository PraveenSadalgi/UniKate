import { Suspense } from "react";
import { redirect } from "next/navigation";
import { Briefcase } from "lucide-react";
import { requireAuthenticatedContext } from "@/lib/auth/session";
import { RecruiterOnboardingForm } from "@/components/onboarding/recruiter-onboarding-form";
import { signOutAction } from "@/lib/auth/actions";

async function RecruiterOnboardingContent() {
  const ctx = await requireAuthenticatedContext();
  if (ctx.profile.role !== "recruiter") {
    redirect("/onboarding/student");
  }
  if (ctx.profile.onboarding_completed && ctx.memberships.length > 0) {
    redirect("/recruiter");
  }

  return (
    <div className="mx-auto w-full max-w-2xl space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#0F766E] text-white">
            <Briefcase className="h-5 w-5" />
          </span>
          <span className="text-lg font-bold text-[#0F172A]">UniKate Recruiter</span>
        </div>
        <form action={signOutAction}>
          <button
            type="submit"
            className="text-sm font-medium text-slate-600 hover:text-[#0F172A]"
          >
            Sign out
          </button>
        </form>
      </div>

      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-8 shadow-sm">
        <div className="mb-6 space-y-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#0F766E]">
            Recruiter Onboarding
          </p>
          <h1 className="text-2xl font-bold text-[#0F172A]">
            Create or join your company workspace
          </h1>
          <p className="text-sm text-slate-600">
            All recruitment drives, job postings, candidate reviews, and interviews are isolated to your company workspace.
          </p>
        </div>

        <RecruiterOnboardingForm email={ctx.email} />
      </div>
    </div>
  );
}

export default function RecruiterOnboardingPage() {
  return (
    <main className="min-h-screen bg-[#F8FAFC] px-4 py-10 sm:px-6">
      <Suspense
        fallback={
          <div className="mx-auto max-w-2xl rounded-2xl border border-[#E2E8F0] bg-white p-8 text-sm text-slate-500">
            Loading recruiter onboarding...
          </div>
        }
      >
        <RecruiterOnboardingContent />
      </Suspense>
    </main>
  );
}
