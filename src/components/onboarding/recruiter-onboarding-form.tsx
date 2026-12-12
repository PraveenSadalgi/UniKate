"use client";

import { useActionState, useState } from "react";
import { AlertCircle, ArrowRight, Loader2 } from "lucide-react";
import {
  createCompanyWorkspaceAction,
  type AuthActionState,
} from "@/lib/auth/actions";
import { slugifyCompanyName } from "@/lib/auth/validation";

const initialState: AuthActionState = {};

export function RecruiterOnboardingForm({ email }: { email: string }) {
  const [companyName, setCompanyName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugEdited, setSlugEdited] = useState(false);

  const [createState, createAction, isCreating] = useActionState(
    createCompanyWorkspaceAction,
    initialState
  );

  function handleNameChange(value: string) {
    setCompanyName(value);
    if (!slugEdited) {
      setSlug(slugifyCompanyName(value));
    }
  }

  return (
    <form action={createAction} className="space-y-4">
      {createState.error ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{createState.error}</span>
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor="companyName" className="block text-sm font-medium text-[#0F172A]">
            Company name <span className="text-red-500">*</span>
          </label>
          <input
            id="companyName"
            name="companyName"
            type="text"
            required
            value={companyName}
            onChange={(e) => handleNameChange(e.target.value)}
            placeholder="Acme Robotics Pvt. Ltd."
            className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="slug" className="block text-sm font-medium text-[#0F172A]">
            Workspace slug <span className="text-red-500">*</span>
          </label>
          <input
            id="slug"
            name="slug"
            type="text"
            required
            value={slug}
            onChange={(e) => {
              setSlugEdited(true);
              setSlug(e.target.value.toLowerCase());
            }}
            placeholder="acme-robotics"
            className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="industry" className="block text-sm font-medium text-[#0F172A]">
            Industry
          </label>
          <input
            id="industry"
            name="industry"
            type="text"
            placeholder="Software & AI"
            className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="companySize" className="block text-sm font-medium text-[#0F172A]">
            Company size
          </label>
          <select
            id="companySize"
            name="companySize"
            defaultValue=""
            className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
          >
            <option value="">Select size</option>
            <option value="1-10">1-10 employees</option>
            <option value="11-50">11-50 employees</option>
            <option value="51-200">51-200 employees</option>
            <option value="201-1000">201-1,000 employees</option>
            <option value="1000+">1,000+ employees</option>
          </select>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="website" className="block text-sm font-medium text-[#0F172A]">
            Company website
          </label>
          <input
            id="website"
            name="website"
            type="url"
            placeholder="https://acmerobotics.example"
            className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="headquarters" className="block text-sm font-medium text-[#0F172A]">
            Headquarters
          </label>
          <input
            id="headquarters"
            name="headquarters"
            type="text"
            placeholder="Bengaluru, India"
            className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
          />
        </div>

        <div className="space-y-1.5 sm:col-span-2">
          <label htmlFor="contactEmail" className="block text-sm font-medium text-[#0F172A]">
            Recruitment contact email
          </label>
          <input
            id="contactEmail"
            name="contactEmail"
            type="email"
            defaultValue={email}
            className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
          />
        </div>

        <div className="space-y-1.5 sm:col-span-2">
          <label htmlFor="description" className="block text-sm font-medium text-[#0F172A]">
            Company description
          </label>
          <textarea
            id="description"
            name="description"
            rows={3}
            placeholder="Describe your company mission, engineering culture, and campus hiring goals..."
            className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2 text-sm text-[#0F172A] focus:border-[#2563EB] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20"
          />
        </div>
      </div>

      <p className="rounded-lg border border-[#E2E8F0] bg-[#EFF6FF] px-3.5 py-2 text-xs text-slate-700">
        New workspaces start with <strong>Unverified</strong> status until verified. You will be assigned the <strong>Company Owner</strong> role to manage jobs and conduct interviews.
      </p>

      <button
        type="submit"
        disabled={isCreating}
        className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#2563EB] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isCreating ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Creating company workspace...
          </>
        ) : (
          <>
            Create Workspace &amp; Enter Recruiter Portal
            <ArrowRight className="h-4 w-4" />
          </>
        )}
      </button>
    </form>
  );
}
