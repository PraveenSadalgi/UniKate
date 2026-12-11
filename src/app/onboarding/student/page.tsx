import { Suspense } from "react";
import { redirect } from "next/navigation";
import { GraduationCap } from "lucide-react";
import { requireAuthenticatedContext } from "@/lib/auth/session";
import { StudentOnboardingForm } from "@/components/onboarding/student-onboarding-form";
import { signOutAction } from "@/lib/auth/actions";

async function StudentOnboardingContent() {
  const ctx = await requireAuthenticatedContext();
  if (ctx.profile.role !== "student") {
    redirect("/onboarding/recruiter");
  }
  if (ctx.profile.onboarding_completed) {
    redirect("/student");
  }

  return (
    <div className="mx-auto w-full max-w-2xl space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#2563EB] text-white">
            <GraduationCap className="h-5 w-5" />
          </span>
          <span className="text-lg font-bold text-[#0F172A]">UniKate</span>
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
          <p className="text-xs font-semibold uppercase tracking-wider text-[#2563EB]">
            Student Onboarding
          </p>
          <h1 className="text-2xl font-bold text-[#0F172A]">
            Set up your academic &amp; career profile
          </h1>
          <p className="text-sm text-slate-600">
            This helps UniKate personalize educational videos, skill gap insights, and eligible job recommendations.
          </p>
        </div>

        <StudentOnboardingForm
          defaultFullName={ctx.profile.full_name}
          email={ctx.email}
        />
      </div>
    </div>
  );
}

export default function StudentOnboardingPage() {
  return (
    <main className="min-h-screen bg-[#F8FAFC] px-4 py-10 sm:px-6">
      <Suspense
        fallback={
          <div className="mx-auto max-w-2xl rounded-2xl border border-[#E2E8F0] bg-white p-8 text-sm text-slate-500">
            Loading student onboarding...
          </div>
        }
      >
        <StudentOnboardingContent />
      </Suspense>
    </main>
  );
}
