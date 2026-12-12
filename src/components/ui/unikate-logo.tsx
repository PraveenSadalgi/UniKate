import { cn } from "@/lib/utils";

export function UniKateLogo({
  size = "md",
  variant = "light",
  showTagline = false,
  className,
}: {
  size?: "sm" | "md" | "lg" | "hero";
  variant?: "light" | "dark";
  showTagline?: boolean;
  className?: string;
}) {
  const iconDims = {
    sm: "h-8 w-8",
    md: "h-9 w-9",
    lg: "h-12 w-12",
    hero: "h-20 w-20",
  }[size];

  const wordSizes = {
    sm: "text-sm",
    md: "text-base",
    lg: "text-xl",
    hero: "text-3xl sm:text-4xl",
  }[size];

  return (
    <span className={cn("inline-flex items-center gap-2.5 select-none", className)}>
      <span
        className={cn(
          "relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-xl shadow-md",
          iconDims
        )}
      >
        <svg
          viewBox="0 0 64 64"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="h-full w-full"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="unikateGradBg" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#2563EB" />
              <stop offset="55%" stopColor="#4F46E5" />
              <stop offset="100%" stopColor="#10B981" />
            </linearGradient>
            <linearGradient id="unikateFacet" x1="14" y1="16" x2="50" y2="48" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="100%" stopColor="#DBEAFE" />
            </linearGradient>
          </defs>
          <rect width="64" height="64" rx="16" fill="url(#unikateGradBg)" />
          {/* Stylized Academic Cap + Upward Career Trajectory Wing */}
          <path
            d="M32 13L11 23.5L32 34L53 23.5L32 13Z"
            fill="url(#unikateFacet)"
          />
          <path
            d="M19 30.5V41.5C19 45.2 24.8 49 32 49C39.2 49 45 45.2 45 41.5V30.5L32 37L19 30.5Z"
            fill="#FFFFFF"
            fillOpacity="0.9"
          />
          {/* Rising Spark / Play Accent */}
          <circle cx="50" cy="44" r="5" fill="#34D399" />
          <path
            d="M50 25.5V38"
            stroke="#93C5FD"
            strokeWidth="2.8"
            strokeLinecap="round"
          />
        </svg>
      </span>

      <span className="flex flex-col leading-tight">
        <span
          className={cn(
            "font-extrabold tracking-tight",
            wordSizes,
            variant === "dark" ? "text-white" : "text-[#0F172A]"
          )}
        >
          UniKate
        </span>
        {showTagline ? (
          <span
            className={cn(
              "text-[11px] font-medium",
              variant === "dark" ? "text-blue-200/90" : "text-slate-500"
            )}
          >
            Learn visually. Verify effortlessly. Hire fairly.
          </span>
        ) : null}
      </span>
    </span>
  );
}
