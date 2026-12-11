"use client";

import { useActionState, useState, useTransition } from "react";
import { Copy, KeyRound, Loader2, Shield, UserPlus, XCircle } from "lucide-react";
import {
  createCompanyInvitationAction,
  revokeInvitationAction,
  updateMemberRoleAction,
  type RecruiterActionResult,
} from "@/lib/actions/recruiter";
import type {
  CompanyInvitationView,
  CompanyTeamMemberView,
} from "@/lib/data/recruiter";
import type { CompanyRole } from "@/types/database";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/form-primitives";
import { PageHeader } from "@/components/ui/dashboard-primitives";

const INITIAL: RecruiterActionResult = { ok: false, message: "" };

export function TeamManagementWorkspace({
  companyId,
  isOwner,
  members,
  invitations,
}: {
  companyId: string;
  isOwner: boolean;
  members: CompanyTeamMemberView[];
  invitations: CompanyInvitationView[];
}) {
  const [inviteState, inviteAction, isInviting] = useActionState(
    createCompanyInvitationAction,
    INITIAL
  );
  const [feedback, setFeedback] = useState("");
  const [copied, setCopied] = useState(false);
  const [isPending, startTransition] = useTransition();

  function handleRoleChange(memberId: string, role: CompanyRole, isActive: boolean) {
    setFeedback("");
    startTransition(async () => {
      const res = await updateMemberRoleAction(companyId, memberId, role, isActive);
      setFeedback(res.message);
    });
  }

  function handleRevoke(invitationId: string) {
    setFeedback("");
    startTransition(async () => {
      const res = await revokeInvitationAction(companyId, invitationId);
      setFeedback(res.message);
    });
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Team Members & Invitations"
        description="Manage authorized Hiring Managers and Interviewers in your company workspace."
      />

      {feedback ? (
        <div className="rounded-lg border border-[#E2E8F0] bg-white px-4 py-2.5 text-sm text-[#0F172A]">
          {feedback}
        </div>
      ) : null}

      {isOwner ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UserPlus className="h-4 w-4 text-[#2563EB]" />
              Invite Colleague
            </CardTitle>
            <CardDescription>
              Invitations generate a SHA-256 hashed one-time token bound to the invited email address.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form action={inviteAction} className="space-y-4">
              <input type="hidden" name="companyId" value={companyId} />

              {inviteState.message ? (
                <div
                  role={inviteState.ok ? "status" : "alert"}
                  className={`space-y-2 rounded-lg border px-3.5 py-3 text-sm ${
                    inviteState.ok
                      ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                      : "border-red-200 bg-red-50 text-red-700"
                  }`}
                >
                  <p>{inviteState.message}</p>
                  {inviteState.generatedToken ? (
                    <div className="flex items-center justify-between gap-2 rounded-md border border-emerald-300 bg-white px-3 py-2 font-mono text-xs text-[#0F172A]">
                      <span className="truncate">{inviteState.generatedToken}</span>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(inviteState.generatedToken ?? "");
                          setCopied(true);
                        }}
                        className="inline-flex shrink-0 items-center gap-1 font-sans font-semibold text-[#2563EB]"
                      >
                        <Copy className="h-3.5 w-3.5" />
                        {copied ? "Copied" : "Copy"}
                      </button>
                    </div>
                  ) : null}
                </div>
              ) : null}

              <div className="grid gap-3 sm:grid-cols-3">
                <div className="space-y-1 sm:col-span-2">
                  <Label htmlFor="inviteEmail">Colleague email</Label>
                  <Input
                    id="inviteEmail"
                    name="email"
                    type="email"
                    required
                    placeholder="interviewer@company.com"
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="inviteRole">Workspace role</Label>
                  <select
                    id="inviteRole"
                    name="role"
                    defaultValue="interviewer"
                    className="h-10 w-full rounded-lg border border-[#E2E8F0] bg-white px-3 text-sm text-[#0F172A]"
                  >
                    <option value="hiring_manager">Hiring Manager</option>
                    <option value="interviewer">Interviewer</option>
                  </select>
                </div>
              </div>

              <Button type="submit" disabled={isInviting}>
                {isInviting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Creating invitation...
                  </>
                ) : (
                  "Generate Invitation Token"
                )}
              </Button>
            </form>
          </CardContent>
        </Card>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="h-4 w-4 text-[#2563EB]" />
              Active Workspace Members ({members.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {members.map((m) => (
              <div
                key={m.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#E2E8F0] p-3"
              >
                <div>
                  <p className="text-sm font-semibold text-[#0F172A]">{m.fullName}</p>
                  <p className="text-xs text-slate-500">{m.email}</p>
                </div>

                {isOwner ? (
                  <div className="flex items-center gap-2">
                    <select
                      aria-label={`Role for ${m.fullName}`}
                      value={m.role}
                      disabled={isPending}
                      onChange={(e) =>
                        handleRoleChange(
                          m.id,
                          e.target.value as CompanyRole,
                          m.is_active
                        )
                      }
                      className="h-8 rounded-md border border-[#E2E8F0] bg-white px-2 text-xs text-[#0F172A]"
                    >
                      <option value="company_owner">Company Owner</option>
                      <option value="hiring_manager">Hiring Manager</option>
                      <option value="interviewer">Interviewer</option>
                    </select>
                    <Badge variant={m.is_active ? "success" : "neutral"}>
                      {m.is_active ? "Active" : "Inactive"}
                    </Badge>
                  </div>
                ) : (
                  <Badge>{m.role.replace("_", " ")}</Badge>
                )}
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-[#2563EB]" />
              Team Invitations ({invitations.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {invitations.length === 0 ? (
              <p className="text-sm text-slate-500">No invitations created yet.</p>
            ) : (
              invitations.map((inv) => (
                <div
                  key={inv.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E2E8F0] p-3"
                >
                  <div>
                    <p className="text-sm font-medium text-[#0F172A]">{inv.email}</p>
                    <p className="text-xs text-slate-500">
                      Role: {inv.role.replace("_", " ")} · Expires{" "}
                      {new Date(inv.expires_at).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge
                      variant={
                        inv.status === "accepted"
                          ? "success"
                          : inv.status === "pending"
                            ? "warning"
                            : "neutral"
                      }
                    >
                      {inv.status}
                    </Badge>
                    {isOwner && inv.status === "pending" ? (
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => handleRevoke(inv.id)}
                        aria-label="Revoke invitation"
                        className="text-red-600 hover:text-red-700"
                      >
                        <XCircle className="h-4 w-4" />
                      </button>
                    ) : null}
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
