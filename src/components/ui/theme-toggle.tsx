"use client";

import { Moon, Sun } from "lucide-react";
import {
  toggleUniKateTheme,
  useUniKateTheme,
} from "@/components/ui/theme-provider";
import { cn } from "@/lib/utils";

export function ThemeToggle({
  variant = "icon",
  className,
}: {
  variant?: "icon" | "pill";
  className?: string;
}) {
  const theme = useUniKateTheme();
  const isDark = theme === "dark";

  return (
    <button
      type="button"
      onClick={toggleUniKateTheme}
      aria-pressed={isDark}
      aria-label={isDark ? "Switch to light theme" : "Switch to dark theme"}
      title={isDark ? "Switch to light mode" : "Switch to dark mode"}
      className={cn(
        "inline-flex items-center justify-center gap-1.5 rounded-lg border text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30",
        variant === "icon" ? "h-9 w-9" : "h-9 px-3",
        isDark
          ? "border-slate-700 bg-slate-800 text-amber-300 hover:bg-slate-700"
          : "border-[#E2E8F0] bg-white text-[#0F172A] hover:bg-slate-50",
        className
      )}
    >
      {isDark ? (
        <Sun className="h-4 w-4 text-amber-300" />
      ) : (
        <Moon className="h-4 w-4 text-indigo-600" />
      )}
      {variant === "pill" ? (
        <span>{isDark ? "Light" : "Dark"}</span>
      ) : null}
    </button>
  );
}
