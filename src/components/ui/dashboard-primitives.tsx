import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-[#0F172A]">
          {title}
        </h1>
        {description ? (
          <p className="mt-1 text-sm text-slate-600">{description}</p>
        ) : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}

const STAT_ACCENT_STYLES = {
  blue: {
    icon: "bg-gradient-to-br from-blue-50 to-sky-100 text-[#2563EB] ring-1 ring-blue-200/70",
    bar: "from-[#2563EB] to-[#0EA5E9]",
    hover: "hover:border-blue-300",
  },
  green: {
    icon: "bg-gradient-to-br from-emerald-50 to-teal-100 text-[#059669] ring-1 ring-emerald-200/70",
    bar: "from-[#10B981] to-[#14B8A6]",
    hover: "hover:border-emerald-300",
  },
  navy: {
    icon: "bg-gradient-to-br from-slate-100 to-indigo-100 text-[#0F172A] ring-1 ring-slate-200/80",
    bar: "from-[#0F172A] to-[#4F46E5]",
    hover: "hover:border-indigo-300",
  },
  violet: {
    icon: "bg-gradient-to-br from-violet-50 to-purple-100 text-[#7C3AED] ring-1 ring-violet-200/70",
    bar: "from-[#7C3AED] to-[#6366F1]",
    hover: "hover:border-violet-300",
  },
  amber: {
    icon: "bg-gradient-to-br from-amber-50 to-orange-100 text-[#D97706] ring-1 ring-amber-200/70",
    bar: "from-[#F59E0B] to-[#F97316]",
    hover: "hover:border-amber-300",
  },
  teal: {
    icon: "bg-gradient-to-br from-teal-50 to-cyan-100 text-[#0D9488] ring-1 ring-teal-200/70",
    bar: "from-[#0D9488] to-[#06B6D4]",
    hover: "hover:border-teal-300",
  },
} as const;

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  accent = "blue",
  href,
}: {
  label: string;
  value: string | number;
  hint?: string;
  icon: LucideIcon;
  accent?: keyof typeof STAT_ACCENT_STYLES;
  href?: string;
}) {
  const styles = STAT_ACCENT_STYLES[accent];

  const inner = (
    <Card
      className={cn(
        "overflow-hidden transition-all duration-200",
        href && `hover:-translate-y-0.5 hover:shadow-md ${styles.hover}`
      )}
    >
      <div className={cn("h-1 w-full bg-gradient-to-r", styles.bar)} />
      <CardContent className="flex items-start justify-between gap-3 p-5">
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            {label}
          </p>
          <p className="text-2xl font-bold text-[#0F172A]">{value}</p>
          {hint ? <p className="text-xs text-slate-500">{hint}</p> : null}
        </div>
        <span
          className={cn(
            "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl",
            styles.icon
          )}
        >
          <Icon className="h-5 w-5" />
        </span>
      </CardContent>
    </Card>
  );

  return href ? <Link href={href}>{inner}</Link> : inner;
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  actionLabel,
  actionHref,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  actionLabel?: string;
  actionHref?: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#E2E8F0] bg-white px-6 py-10 text-center">
      <span className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-[#EFF6FF] text-[#2563EB]">
        <Icon className="h-5 w-5" />
      </span>
      <h4 className="text-sm font-semibold text-[#0F172A]">{title}</h4>
      <p className="mt-1 max-w-sm text-xs text-slate-600">{description}</p>
      {actionLabel && actionHref ? (
        <Link
          href={actionHref}
          className="mt-4 inline-flex items-center rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-700"
        >
          {actionLabel}
        </Link>
      ) : null}
    </div>
  );
}
