import Link from "next/link";
import { GraduationCap } from "lucide-react";

export function PublicFooter() {
  return (
    <footer className="border-t border-[#E2E8F0] bg-[#F0F7F4]">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-4">
          <div className="space-y-3 md:col-span-2">
            <Link href="/" className="flex items-center gap-2 text-[#0F172A]">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0F766E] text-white">
                <GraduationCap className="h-4 w-4" />
              </span>
              <span className="font-bold">UniKate</span>
            </Link>
            <p className="max-w-md text-sm text-slate-600">
              From Learning to Getting Hired, Unified. Connecting AI-generated educational videos, consent-based academic credential management, explainable job discovery, and structured interviews.
            </p>
            <p className="text-xs font-medium text-[#0F766E]">
              Learn visually. Verify effortlessly. Hire fairly.
            </p>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[#0F172A]">
              Platform
            </h4>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li><Link href="/features" className="hover:text-[#0F766E]">Features</Link></li>
              <li><Link href="/how-it-works" className="hover:text-[#0F766E]">How It Works</Link></li>
              <li><Link href="/for-students" className="hover:text-[#0F766E]">For Students</Link></li>
              <li><Link href="/for-companies" className="hover:text-[#0F766E]">For Companies</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[#0F172A]">
              Get Started
            </h4>
            <ul className="mt-3 space-y-2 text-sm text-slate-600">
              <li><Link href="/sign-up?role=student" className="hover:text-[#0F766E]">Student Registration</Link></li>
              <li><Link href="/sign-up?role=recruiter" className="hover:text-[#0F766E]">Company Workspace</Link></li>
              <li><Link href="/sign-in" className="hover:text-[#0F766E]">Sign In</Link></li>
              <li><Link href="/about" className="hover:text-[#0F766E]">About Team LoadBalancers</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-8 flex flex-col items-center justify-between gap-2 border-t border-[#E2E8F0] pt-6 text-xs text-slate-500 sm:flex-row">
          <p>UniKate — Built by Team LoadBalancers</p>
          <p>Responsible AI · Consent-First Credentials · Flag, Not Reject</p>
        </div>
      </div>
    </footer>
  );
}
