"use client";

import { useActionState, useState } from "react";
import { AlertCircle, ArrowRight, Loader2 } from "lucide-react";
import { StudentAiProfileAssistant } from "@/components/student/student-ai-profile-assistant";
import {
  completeStudentOnboardingAction,
  skipStudentOnboardingAction,
  type AuthActionState,
} from "@/lib/auth/actions";

interface StudentOnboardingFormProps {
  defaultFullName: string;
  email: string;
}

const initialState: AuthActionState = {};

export function StudentOnboardingForm({
  defaultFullName,
  email,
}: StudentOnboardingFormProps) {
  const [aiSavedOnce, setAiSavedOnce] = useState(false);
  const [state, formAction, isPending] = useActionState(
    completeStudentOnboardingAction,
    initialState
  );

  return (
    <div className="space-y-6">
      {aiSavedOnce ? (
        <form action={skipStudentOnboardingAction}>
          <button
            type="submit"
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700"
          >
            🎉 Profile Saved — Continue to Student Portal 🚀
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>
      ) : null}

      <StudentAiProfileAssistant onSaved={() => setAiSavedOnce(true)} />

      <form action={formAction} className="space-y-5">
        {state.error ? (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{state.error}</span>
          </div>
        ) : null}

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="fullName" className="block text-sm font-medium text-[#0F172A]">
              Full name <span className="text-red-500">*</span>
            </label>
            <input
              id="fullName"
              name="fullName"
              type="text"
              required
              defaultValue={defaultFullName}
              className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="email" className="block text-sm font-medium text-[#0F172A]">
              Account email
            </label>
            <input
              id="email"
              type="email"
              value={email}
              disabled
              className="w-full rounded-lg border border-[#E2E8F0] bg-slate-50 px-3.5 py-2 text-sm text-slate-500"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="institution" className="block text-sm font-medium text-[#0F172A]">
              College / Institution
            </label>
            <input
              id="institution"
              name="institution"
              type="text"
              placeholder="e.g., RV College of Engineering"
              className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="university" className="block text-sm font-medium text-[#0F172A]">
              University
            </label>
            <input
              id="university"
              name="university"
              type="text"
              placeholder="e.g., VTU"
              className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="degree" className="block text-sm font-medium text-[#0F172A]">
              Degree / Course
            </label>
            <input
              id="degree"
              name="degree"
              type="text"
              placeholder="e.g., B.E. / B.Tech"
              className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="specialization" className="block text-sm font-medium text-[#0F172A]">
              Specialization / Branch
            </label>
            <input
              id="specialization"
              name="specialization"
              type="text"
              placeholder="e.g., Computer Science & Engineering"
              className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="currentSemester" className="block text-sm font-medium text-[#0F172A]">
              Current semester
            </label>
            <input
              id="currentSemester"
              name="currentSemester"
              type="number"
              min={1}
              max={16}
              placeholder="e.g., 6"
              className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="graduationYear" className="block text-sm font-medium text-[#0F172A]">
              Graduation year
            </label>
            <input
              id="graduationYear"
              name="graduationYear"
              type="number"
              min={1990}
              max={2100}
              placeholder="e.g., 2027"
              className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
            />
          </div>

          <div className="space-y-1.5 sm:col-span-2">
            <label htmlFor="cgpa" className="block text-sm font-medium text-[#0F172A]">
              Current CGPA (out of 10, optional)
            </label>
            <input
              id="cgpa"
              name="cgpa"
              type="number"
              step="0.01"
              min={0}
              max={10}
              placeholder="e.g., 8.65"
              className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
            />
          </div>
        </div>

        <div className="space-y-4 border-t border-[#E2E8F0] pt-4">
          <div className="space-y-1.5">
            <label htmlFor="technicalSkills" className="block text-sm font-medium text-[#0F172A]">
              Technical skills (comma-separated)
            </label>
            <input
              id="technicalSkills"
              name="technicalSkills"
              type="text"
              placeholder="React, TypeScript, Node.js, PostgreSQL, Python"
              className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="softSkills" className="block text-sm font-medium text-[#0F172A]">
              Soft skills (comma-separated)
            </label>
            <input
              id="softSkills"
              name="softSkills"
              type="text"
              placeholder="Communication, Problem Solving, Team Leadership"
              className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="careerInterests" className="block text-sm font-medium text-[#0F172A]">
              Career interests (comma-separated)
            </label>
            <input
              id="careerInterests"
              name="careerInterests"
              type="text"
              placeholder="Full-Stack Engineering, Applied AI, Cloud Systems"
              className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="preferredRoles" className="block text-sm font-medium text-[#0F172A]">
                Preferred job roles
              </label>
              <input
                id="preferredRoles"
                name="preferredRoles"
                type="text"
                placeholder="Software Engineer, Backend Intern"
                className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="preferredLocations" className="block text-sm font-medium text-[#0F172A]">
                Preferred work locations
              </label>
              <input
                id="preferredLocations"
                name="preferredLocations"
                type="text"
                placeholder="Bengaluru, Hyderabad, Remote"
                className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
              />
            </div>
          </div>
        </div>

        <button
          type="submit"
          disabled={isPending}
          className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#2563EB] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isPending ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Saving your academic profile...
            </>
          ) : (
            <>
              Save &amp; Continue to Student Portal
              <ArrowRight className="h-4 w-4" />
            </>
          )}
        </button>
      </form>

      <form action={skipStudentOnboardingAction} className="text-center">
        <button
          type="submit"
          className="text-sm font-medium text-slate-500 hover:text-[#0F172A] hover:underline"
        >
          Complete optional details later &rarr;
        </button>
      </form>
    </div>
  );
}
