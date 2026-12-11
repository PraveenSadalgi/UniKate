"use client";

import { useActionState, useState } from "react";
import { Building2, Loader2, ShieldAlert, Upload } from "lucide-react";
import {
  updateCompanyProfileAction,
  type RecruiterActionResult,
} from "@/lib/actions/recruiter";
import type { CompanyRow } from "@/types/database";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Label, Textarea } from "@/components/ui/form-primitives";
import { PageHeader } from "@/components/ui/dashboard-primitives";

const INITIAL: RecruiterActionResult = { ok: false, message: "" };

export function CompanyProfileWorkspace({
  company,
  canEdit,
}: {
  company: CompanyRow;
  canEdit: boolean;
}) {
  const [state, formAction, isPending] = useActionState(
    updateCompanyProfileAction,
    INITIAL
  );
  const [logoUrl, setLogoUrl] = useState(company.logo_url ?? "");
  const [logoStatus, setLogoStatus] = useState("");
  const [uploadingLogo, setUploadingLogo] = useState(false);

  async function handleLogoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingLogo(true);
    setLogoStatus("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("companyId", company.id);
      const res = await fetch("/api/recruiter/company/logo", {
        method: "POST",
        body: fd,
      });
      const json = (await res.json()) as { logoUrl?: string; error?: string };
      if (!res.ok || !json.logoUrl) {
        setLogoStatus(json.error ?? "Logo upload failed.");
      } else {
        setLogoUrl(json.logoUrl);
        setLogoStatus("Company logo updated.");
      }
    } catch {
      setLogoStatus("Network error uploading logo.");
    } finally {
      setUploadingLogo(false);
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Company Workspace Profile"
        description="Manage your organization details, logo, contact channels, and verification status."
      />

      <Card>
        <CardContent className="flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#E2E8F0] bg-[#EFF6FF] text-[#2563EB]">
              {logoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={logoUrl}
                  alt={company.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <Building2 className="h-7 w-7" />
              )}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-bold text-[#0F172A]">{company.name}</h2>
                <Badge variant={company.is_verified ? "success" : "neutral"}>
                  {company.verification_status}
                </Badge>
              </div>
              <p className="text-xs text-slate-500">Workspace slug: /{company.slug}</p>
              {canEdit ? (
                <label className="mt-2 inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-[#2563EB] hover:underline">
                  <Upload className="h-3.5 w-3.5" />
                  {uploadingLogo ? "Uploading logo..." : "Upload company logo"}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/svg+xml"
                    onChange={handleLogoUpload}
                    className="sr-only"
                  />
                </label>
              ) : null}
              {logoStatus ? (
                <p className="mt-1 text-xs text-slate-600">{logoStatus}</p>
              ) : null}
            </div>
          </div>

          {!company.is_verified ? (
            <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800 sm:max-w-xs">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                Company verification is controlled by platform review and cannot be self-enabled.
              </span>
            </div>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Organization Details</CardTitle>
          <CardDescription>
            {canEdit
              ? "Published jobs display this company profile to prospective candidates."
              : "Read-only view — only Company Owners can edit workspace details."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form action={formAction} className="space-y-4">
            <input type="hidden" name="companyId" value={company.id} />

            {state.message ? (
              <div
                role={state.ok ? "status" : "alert"}
                className={`rounded-lg border px-3.5 py-2.5 text-sm ${
                  state.ok
                    ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                    : "border-red-200 bg-red-50 text-red-700"
                }`}
              >
                {state.message}
              </div>
            ) : null}

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="name">Company name</Label>
                <Input
                  id="name"
                  name="name"
                  required
                  disabled={!canEdit}
                  defaultValue={company.name}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="industry">Industry</Label>
                <Input
                  id="industry"
                  name="industry"
                  disabled={!canEdit}
                  defaultValue={company.industry ?? ""}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="website">Website</Label>
                <Input
                  id="website"
                  name="website"
                  type="url"
                  disabled={!canEdit}
                  defaultValue={company.website ?? ""}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="companySize">Company size</Label>
                <Input
                  id="companySize"
                  name="companySize"
                  disabled={!canEdit}
                  defaultValue={company.company_size ?? ""}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="headquarters">Headquarters</Label>
                <Input
                  id="headquarters"
                  name="headquarters"
                  disabled={!canEdit}
                  defaultValue={company.headquarters ?? ""}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="contactEmail">Recruitment contact email</Label>
                <Input
                  id="contactEmail"
                  name="contactEmail"
                  type="email"
                  disabled={!canEdit}
                  defaultValue={company.contact_email ?? ""}
                />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="contactPhone">Contact phone</Label>
                <Input
                  id="contactPhone"
                  name="contactPhone"
                  disabled={!canEdit}
                  defaultValue={company.contact_phone ?? ""}
                />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="description">Company description</Label>
                <Textarea
                  id="description"
                  name="description"
                  disabled={!canEdit}
                  defaultValue={company.description ?? ""}
                />
              </div>
            </div>

            {canEdit ? (
              <Button type="submit" disabled={isPending}>
                {isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  "Save Company Profile"
                )}
              </Button>
            ) : null}
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
