import Link from "next/link";
import { Suspense } from "react";
import { AuthShell } from "@/components/auth/auth-shell";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";

export default function ResetPasswordPage() {
  return (
    <AuthShell
      title="Choose a new password"
      subtitle="Enter a strong password with at least 8 characters"
      footer={
        <>
          Need a fresh link?{" "}
          <Link
            href="/forgot-password"
            className="font-semibold text-[#0F766E] hover:underline"
          >
            Request password reset
          </Link>
        </>
      }
    >
      <Suspense fallback={<div className="h-48 animate-pulse rounded-lg bg-slate-100" />}>
        <ResetPasswordForm />
      </Suspense>
    </AuthShell>
  );
}
