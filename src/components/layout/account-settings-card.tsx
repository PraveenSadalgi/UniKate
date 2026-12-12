import Link from "next/link";
import { KeyRound, Palette, Shield } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/dashboard-primitives";
import { ThemeToggle } from "@/components/ui/theme-toggle";

export function AccountSettingsCard({
  fullName,
  email,
  roleLabel,
  workspaceName,
}: {
  fullName: string;
  email: string;
  roleLabel: string;
  workspaceName?: string;
}) {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Account & Security Settings"
        description="Manage your authenticated UniKate identity and security credentials."
      />

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Shield className="h-4 w-4 text-[#2563EB]" />
              Account Identity
            </CardTitle>
            <CardDescription>Verified via Supabase Authentication</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex justify-between border-b border-[#E2E8F0] pb-2">
              <span className="text-slate-500">Name</span>
              <span className="font-medium text-[#0F172A]">{fullName || "—"}</span>
            </div>
            <div className="flex justify-between border-b border-[#E2E8F0] pb-2">
              <span className="text-slate-500">Email</span>
              <span className="font-medium text-[#0F172A]">{email}</span>
            </div>
            <div className="flex justify-between border-b border-[#E2E8F0] pb-2">
              <span className="text-slate-500">Role</span>
              <Badge>{roleLabel}</Badge>
            </div>
            {workspaceName ? (
              <div className="flex justify-between">
                <span className="text-slate-500">Workspace</span>
                <span className="font-medium text-[#0F172A]">{workspaceName}</span>
              </div>
            ) : null}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <KeyRound className="h-4 w-4 text-[#2563EB]" />
              Password &amp; Recovery
            </CardTitle>
            <CardDescription>
              Update your password or request a recovery email at any time.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Link
              href="/reset-password"
              className="inline-flex items-center justify-center rounded-lg bg-[#2563EB] px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
            >
              Change Password
            </Link>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-4">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Palette className="h-4 w-4 text-[#2563EB]" />
              Appearance &amp; Theme
            </CardTitle>
            <CardDescription>
              Switch between Light and Dark mode across all portals, cards, forms, and buttons.
            </CardDescription>
          </div>
          <ThemeToggle variant="pill" />
        </CardHeader>
      </Card>
    </div>
  );
}
