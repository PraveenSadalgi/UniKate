"use client";

import { useActionState, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  Building2,
  KeyRound,
  Loader2,
} from "lucide-react";
import {
  acceptCompanyInvitationAction,
  createCompanyWorkspaceAction,
  type AuthActionState,
} from "@/lib/auth/actions";
import { slugifyCompanyName } from "@/lib/auth/validation";

const initialState: AuthActionState = {};

export function RecruiterOnboardingForm({ email }: { email: string }) {
  const [mode, setMode] = useState<"create" | "invite">("create");
  const [companyName, setCompanyName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugEdited, setSlugEdited] = useState(false);

  const [createState, createAction, isCreating] = useActionState(
    createCompanyWorkspaceAction,
    initialState
  );
  const [inviteState, inviteAction, isAccepting] = useActionState(
    acceptCompanyInvitationAction,
    initialState
  );

  function handleNameChange(value: string) {
    setCompanyName(value);
    if (!slugEdited) {
      setSlug(slugifyCompanyName(value));
    }
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={() => setMode("create")}
          aria-pressed={mode === "create"}
          className={`flex items-center justify-center gap-2 rounded-lg border px-3 py-2.5 text-sm font-medium transition-colors ${
            mode === "create"
              ? "border-[#0F766E] bg-[#E6F4F1] text-[#0F766E]"
              : "border-[#E2E8F0] bg-white text-slate-700 hover:bg-slate-50"
          }`}
        >
          <Building2 className="h-4 w-4" />
          Create Workspace
        </button>
        <button
          type="button"
          onClick={() => setMode("invite")}
          aria-pressed={mode === "invite"}
          className={`flex items-center justify-center gap-2 rounded-lg border px-3 py-2.5 text-sm font-medium transition-colors ${
            mode === "invite"
              ? "border-[#0F766E] bg-[#E6F4F1] text-[#0F766E]"
              : "border-[#E2E8F0] bg-white text-slate-700 hover:bg-slate-50"
          }`}
        >
          <KeyRound className="h-4 w-4" />
          Join via Invite
        </button>
      </div>

      {mode === "create" ? (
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
                className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2 text-sm text-[#0F172A] focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/20"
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
                className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2 text-sm text-[#0F172A] focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/20"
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
                className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2 text-sm text-[#0F172A] focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/20"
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
                className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2 text-sm text-[#0F172A] focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/20"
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
                className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2 text-sm text-[#0F172A] focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/20"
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
                className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2 text-sm text-[#0F172A] focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/20"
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
                className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2 text-sm text-[#0F172A] focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/20"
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
                className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2 text-sm text-[#0F172A] focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/20"
              />
            </div>
          </div>

          <p className="rounded-lg border border-[#E2E8F0] bg-[#E6F4F1] px-3.5 py-2 text-xs text-slate-700">
            New workspaces start with <strong>Unverified</strong> status until verified. You will be assigned the <strong>Company Owner</strong> role.
          </p>

          <button
            type="submit"
            disabled={isCreating}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#B45309] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-amber-800 disabled:cursor-not-allowed disabled:opacity-60"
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
      ) : (
        <form action={inviteAction} className="space-y-4">
          {inviteState.error ? (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{inviteState.error}</span>
            </div>
          ) : null}

          <div className="space-y-1.5">
            <label htmlFor="token" className="block text-sm font-medium text-[#0F172A]">
              Workspace invitation token
            </label>
            <input
              id="token"
              name="token"
              type="text"
              required
              placeholder="Paste the invitation token sent to your email"
              className="w-full rounded-lg border border-[#E2E8F0] bg-white px-3.5 py-2.5 text-sm text-[#0F172A] focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/20"
            />
            <p className="text-xs text-slate-500">
              Invitations are bound to your signed-in email ({email}).
            </p>
          </div>

          <button
            type="submit"
            disabled={isAccepting}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#B45309] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-amber-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isAccepting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Verifying invitation...
              </>
            ) : (
              <>
                Join Company Workspace
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </form>
      )}
    </div>
  );
}
