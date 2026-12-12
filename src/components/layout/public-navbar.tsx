"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { GraduationCap, Menu, X } from "lucide-react";
import { cn } from "@/lib/utils";

const PUBLIC_LINKS = [
  { href: "/", label: "Home" },
  { href: "/features", label: "Features" },
  { href: "/how-it-works", label: "How It Works" },
  { href: "/for-students", label: "For Students" },
  { href: "/for-companies", label: "For Companies" },
  { href: "/about", label: "About" },
] as const;

export function PublicNavbar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="border-b border-[#E2E8F0] bg-[#FAFDFC]">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2.5 text-[#0F172A]">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#0F766E] text-white shadow-xs">
            <GraduationCap className="h-5 w-5" />
          </span>
          <span className="text-lg font-bold tracking-tight">UniKate</span>
        </Link>

        <nav aria-label="Primary navigation" className="hidden items-center gap-1 md:flex">
          {PUBLIC_LINKS.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                  active
                    ? "bg-[#E6F4F1] text-[#0F5F58]"
                    : "text-slate-600 hover:bg-[#F0F7F4] hover:text-[#0F172A]"
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-2.5 md:flex">
          <Link
            href="/sign-in"
            className="rounded-lg border border-[#E2E8F0] bg-[#FAFDFC] px-4 py-2 text-sm font-semibold text-[#0F172A] transition-colors hover:bg-[#F0F7F4]"
          >
            Sign In
          </Link>
          <Link
            href="/sign-up"
            className="rounded-lg bg-[#B45309] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-amber-800"
          >
            Get Started
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-label="Toggle navigation menu"
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#E2E8F0] text-[#0F172A] transition-colors hover:bg-[#F0F7F4] md:hidden"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen ? (
        <div className="border-t border-[#E2E8F0] bg-[#FAFDFC] px-4 py-4 md:hidden">
          <nav className="flex flex-col space-y-1">
            {PUBLIC_LINKS.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    "rounded-lg px-3 py-2.5 text-sm font-medium",
                    active
                      ? "bg-[#E6F4F1] text-[#0F5F58]"
                      : "text-slate-700 hover:bg-[#F0F7F4]"
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
          <div className="mt-4 grid grid-cols-2 gap-2.5 border-t border-[#E2E8F0] pt-4">
            <Link
              href="/sign-in"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg border border-[#E2E8F0] bg-[#FAFDFC] px-4 py-2.5 text-center text-sm font-semibold text-[#0F172A] transition-colors hover:bg-[#F0F7F4]"
            >
              Sign In
            </Link>
            <Link
              href="/sign-up"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg bg-[#B45309] px-4 py-2.5 text-center text-sm font-semibold text-white transition-colors hover:bg-amber-800"
            >
              Get Started
            </Link>
          </div>
        </div>
      ) : null}
    </header>
  );
}
