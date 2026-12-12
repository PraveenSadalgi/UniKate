"use client";

import { useEffect, useState } from "react";
import { UniKateLogo } from "@/components/ui/unikate-logo";

const SPLASH_STORAGE_KEY = "unikate_platform_splash_seen";

export function PlatformSplashScreen() {
  const [phase, setPhase] = useState<"showing" | "fading" | "done">("showing");

  useEffect(() => {
    let alreadyOpened = false;
    try {
      alreadyOpened = window.sessionStorage.getItem(SPLASH_STORAGE_KEY) === "1";
      window.sessionStorage.setItem(SPLASH_STORAGE_KEY, "1");
    } catch {
      alreadyOpened = false;
    }

    const holdMs = alreadyOpened ? 80 : 950;
    const fadeTimer = setTimeout(() => {
      setPhase("fading");
    }, holdMs);

    const doneTimer = setTimeout(() => {
      setPhase("done");
    }, holdMs + 420);

    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(doneTimer);
    };
  }, []);

  if (phase === "done") return null;

  return (
    <div
      role="status"
      aria-label="Opening UniKate platform"
      onClick={() => setPhase("done")}
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden bg-[#0F172A] px-6 text-white transition-all duration-500 ${
        phase === "fading"
          ? "pointer-events-none scale-[1.03] opacity-0"
          : "opacity-100"
      }`}
    >
      {/* Ambient Radial Color Glows */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 left-1/4 h-96 w-96 rounded-full bg-blue-600/25 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-28 right-1/4 h-96 w-96 rounded-full bg-emerald-500/20 blur-3xl"
      />

      <div className="relative flex flex-col items-center text-center">
        <div className="animate-unikate-float mb-6 rounded-3xl border border-white/15 bg-white/5 p-5 shadow-2xl backdrop-blur-md">
          <UniKateLogo size="hero" variant="dark" showTagline />
        </div>

        <p className="text-sm font-medium tracking-wide text-blue-200/90">
          From Learning to Getting Hired, Unified.
        </p>

        {/* Animated Loading Bar */}
        <div className="mt-6 h-1.5 w-52 overflow-hidden rounded-full bg-white/10">
          <div className="animate-unikate-progress h-full rounded-full bg-gradient-to-r from-[#3B82F6] via-[#8B5CF6] to-[#10B981]" />
        </div>

        <p className="mt-3 text-[11px] font-medium uppercase tracking-widest text-slate-400">
          Preparing your workspace...
        </p>
      </div>
    </div>
  );
}
