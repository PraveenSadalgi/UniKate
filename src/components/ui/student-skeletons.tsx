"use client";

import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/form-primitives";

export function StudentDashboardSkeleton() {
  return (
    <div role="status" aria-label="Loading student dashboard" className="space-y-6">
      <span className="sr-only">Loading student dashboard...</span>

      {/* Hero Banner Skeleton */}
      <div className="overflow-hidden rounded-2xl bg-gradient-to-r from-[#0F172A] via-[#1E3A8A] to-[#4338CA] p-6 shadow-lg sm:p-7">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex-1 space-y-3">
            <div className="h-5 w-48 animate-pulse rounded-full bg-white/15" />
            <div className="h-8 w-72 animate-pulse rounded-lg bg-white/20" />
            <div className="h-4 w-full max-w-xl animate-pulse rounded bg-white/15" />
            <div className="flex flex-wrap gap-2.5 pt-2">
              <div className="h-10 w-40 animate-pulse rounded-xl bg-violet-400/35" />
              <div className="h-10 w-44 animate-pulse rounded-xl bg-blue-400/35" />
              <div className="h-10 w-32 animate-pulse rounded-xl bg-white/15" />
            </div>
          </div>
          <div className="w-full max-w-sm space-y-3 rounded-xl border border-white/15 bg-white/10 p-4">
            <div className="flex justify-between">
              <div className="h-3.5 w-36 animate-pulse rounded bg-white/20" />
              <div className="h-4 w-20 animate-pulse rounded-full bg-emerald-400/30" />
            </div>
            <div className="h-2.5 w-full animate-pulse rounded-full bg-white/20" />
            <div className="h-3 w-44 animate-pulse rounded bg-white/15" />
          </div>
        </div>
      </div>

      {/* 4 Pillar Stat Card Skeletons */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          "from-[#10B981] to-[#14B8A6]",
          "from-[#F59E0B] to-[#F97316]",
          "from-[#7C3AED] to-[#6366F1]",
          "from-[#2563EB] to-[#0EA5E9]",
        ].map((barGrad, idx) => (
          <Card key={idx} className="overflow-hidden">
            <div className={`h-1 w-full bg-gradient-to-r ${barGrad}`} />
            <CardContent className="flex items-start justify-between gap-3 p-5">
              <div className="space-y-2 flex-1">
                <Skeleton className="h-3 w-24" />
                <Skeleton className="h-7 w-16" />
                <Skeleton className="h-3 w-32" />
              </div>
              <Skeleton className="h-11 w-11 rounded-xl shrink-0" />
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Two-Column Overview Card Skeletons */}
      <div className="grid gap-6 lg:grid-cols-2">
        {["from-amber-500 to-orange-500", "from-violet-600 to-indigo-600"].map(
          (barGrad, idx) => (
            <Card key={idx} className="overflow-hidden">
              <div className={`h-1 bg-gradient-to-r ${barGrad}`} />
              <CardHeader className="flex flex-row items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <Skeleton className="h-9 w-9 rounded-xl" />
                  <div className="space-y-1.5">
                    <Skeleton className="h-4 w-44" />
                    <Skeleton className="h-3 w-32" />
                  </div>
                </div>
                <Skeleton className="h-6 w-16 rounded-lg" />
              </CardHeader>
              <CardContent className="space-y-2.5">
                {[0, 1, 2].map((row) => (
                  <div
                    key={row}
                    className="flex items-center justify-between rounded-xl border border-slate-100 p-3"
                  >
                    <div className="space-y-1.5">
                      <Skeleton className="h-4 w-40" />
                      <Skeleton className="h-3 w-28" />
                    </div>
                    <Skeleton className="h-5 w-16 rounded-full" />
                  </div>
                ))}
              </CardContent>
            </Card>
          )
        )}
      </div>
    </div>
  );
}

export function StudentWorkspaceSkeleton({
  variant = "list",
}: {
  variant?: "jobs" | "learning" | "vault" | "profile" | "list";
}) {
  return (
    <div
      role="status"
      aria-label={`Loading ${variant} workspace`}
      className="space-y-6"
    >
      <span className="sr-only">Loading content...</span>

      {/* Page Header Skeleton */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <Skeleton className="h-7 w-64" />
          <Skeleton className="h-4 w-96 max-w-full" />
        </div>
        <div className="flex gap-2">
          <Skeleton className="h-9 w-32 rounded-lg" />
          <Skeleton className="h-9 w-36 rounded-lg" />
        </div>
      </div>

      {variant === "jobs" ? (
        <>
          <div className="flex flex-wrap gap-3">
            <Skeleton className="h-10 flex-1 min-w-[220px]" />
            <Skeleton className="h-10 w-32" />
            <Skeleton className="h-10 w-36" />
          </div>
          {[0, 1, 2].map((card) => (
            <Card key={card} className="overflow-hidden border-indigo-100">
              <div className="h-1 bg-gradient-to-r from-[#2563EB] via-[#4F46E5] to-amber-500" />
              <CardContent className="space-y-4 p-5">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex items-start gap-3.5">
                    <Skeleton className="h-12 w-12 rounded-xl" />
                    <div className="space-y-2">
                      <Skeleton className="h-5 w-48" />
                      <Skeleton className="h-3.5 w-36" />
                    </div>
                  </div>
                  <div className="space-y-2 w-48">
                    <Skeleton className="h-3 w-full" />
                    <Skeleton className="h-2 w-full rounded-full" />
                  </div>
                </div>
                <Skeleton className="h-12 w-full rounded-xl" />
              </CardContent>
            </Card>
          ))}
        </>
      ) : null}

      {variant === "learning" ? (
        <>
          <Card className="overflow-hidden border-violet-200">
            <div className="h-1 bg-gradient-to-r from-[#7C3AED] via-[#4F46E5] to-[#2563EB]" />
            <CardContent className="space-y-4 p-5">
              <div className="flex gap-2">
                <Skeleton className="h-9 w-40 rounded-xl" />
                <Skeleton className="h-9 w-32 rounded-xl" />
              </div>
              <Skeleton className="h-24 w-full rounded-xl" />
              <div className="grid gap-3 sm:grid-cols-4">
                <Skeleton className="h-10" />
                <Skeleton className="h-10" />
                <Skeleton className="h-10" />
                <Skeleton className="h-10" />
              </div>
            </CardContent>
          </Card>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((v) => (
              <Card key={v} className="overflow-hidden">
                <Skeleton className="h-36 w-full rounded-none" />
                <CardContent className="space-y-2.5 p-4">
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-3 w-1/2" />
                  <Skeleton className="h-8 w-full rounded-lg" />
                </CardContent>
              </Card>
            ))}
          </div>
        </>
      ) : null}

      {variant === "vault" ? (
        <>
          <div className="flex gap-2">
            <Skeleton className="h-9 w-36 rounded-xl" />
            <Skeleton className="h-9 w-48 rounded-xl" />
            <Skeleton className="h-9 w-36 rounded-xl" />
          </div>
          <Card className="overflow-hidden border-emerald-200">
            <div className="h-1 bg-gradient-to-r from-emerald-500 to-teal-500" />
            <CardContent className="space-y-4 p-5">
              <Skeleton className="h-28 w-full rounded-xl" />
              <div className="grid gap-3 sm:grid-cols-2">
                <Skeleton className="h-20 rounded-xl" />
                <Skeleton className="h-20 rounded-xl" />
              </div>
            </CardContent>
          </Card>
        </>
      ) : null}

      {variant === "profile" ? (
        <>
          <Card className="overflow-hidden border-indigo-200">
            <div className="h-1 bg-gradient-to-r from-[#2563EB] via-[#6366F1] to-[#10B981]" />
            <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-4">
                <Skeleton className="h-16 w-16 rounded-full" />
                <div className="space-y-2">
                  <Skeleton className="h-5 w-44" />
                  <Skeleton className="h-3.5 w-32" />
                </div>
              </div>
              <Skeleton className="h-8 w-64 rounded-lg" />
            </CardContent>
          </Card>
          <div className="flex flex-wrap gap-2">
            {[0, 1, 2, 3, 4].map((t) => (
              <Skeleton key={t} className="h-9 w-32 rounded-xl" />
            ))}
          </div>
          <Card>
            <CardContent className="grid gap-4 p-5 sm:grid-cols-2">
              {[0, 1, 2, 3, 4, 5].map((f) => (
                <Skeleton key={f} className="h-12 rounded-lg" />
              ))}
            </CardContent>
          </Card>
        </>
      ) : null}

      {variant === "list" ? (
        <Card>
          <CardContent className="space-y-3 p-5">
            {[0, 1, 2, 3].map((row) => (
              <div
                key={row}
                className="flex items-center justify-between rounded-xl border border-slate-100 p-4"
              >
                <div className="space-y-2">
                  <Skeleton className="h-4 w-56" />
                  <Skeleton className="h-3 w-40" />
                </div>
                <Skeleton className="h-8 w-24 rounded-lg" />
              </div>
            ))}
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}

export function SkeletonLoaderShowcase() {
  const [preset, setPreset] = useState<"dashboard" | "jobs" | "learning" | "vault" | "profile">(
    "dashboard"
  );

  return (
    <Card className="overflow-hidden border-indigo-200/80">
      <div className="h-1 bg-gradient-to-r from-[#2563EB] via-[#7C3AED] to-[#10B981]" />
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle>Skeleton Loader Examples</CardTitle>
          <CardDescription>
            Preview UniKate&apos;s shimmering loading placeholders used while Student Portal sections stream in.
          </CardDescription>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { key: "dashboard", label: "Dashboard" },
              { key: "jobs", label: "Jobs" },
              { key: "learning", label: "AI Video Studio" },
              { key: "vault", label: "Document Vault" },
              { key: "profile", label: "Profile" },
            ] as const
          ).map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setPreset(item.key)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                preset === item.key
                  ? "bg-gradient-to-r from-[#2563EB] to-[#4F46E5] text-white shadow-xs"
                  : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </CardHeader>
      <CardContent className="rounded-b-xl bg-slate-50/70 p-5 border-t border-slate-100">
        {preset === "dashboard" ? (
          <StudentDashboardSkeleton />
        ) : (
          <StudentWorkspaceSkeleton variant={preset} />
        )}
      </CardContent>
    </Card>
  );
}
