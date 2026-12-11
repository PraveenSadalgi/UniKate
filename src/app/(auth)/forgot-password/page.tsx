import Link from "next/link";
import { Suspense } from "react";
import { AuthShell } from "@/components/auth/auth-shell";
import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";

export default function ForgotPasswordPage() {
  return (
    <AuthShell
      title="Reset your password"
      subtitle="Enter your email address and we will send a recovery link"
      footer={
        <>
          Remembered your password?{" "}
          <Link href="/sign-in" className="font-semibold text-[#2563EB] hover:underline">
            Back to sign in
          </Link>
        </>
      }
    >
      <Suspense fallback={<div className="h-36 animate-pulse rounded-lg bg-slate-100" />}>
        <ForgotPasswordForm />
      </Suspense>
    </AuthShell>
  );
}
