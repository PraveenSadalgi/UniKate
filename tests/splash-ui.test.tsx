import { describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { PlatformSplashScreen } from "@/components/ui/platform-splash-screen";
import {
  SkeletonLoaderShowcase,
  StudentDashboardSkeleton,
} from "@/components/ui/student-skeletons";
import { ThemeProvider } from "@/components/ui/theme-provider";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { UniKateLogo } from "@/components/ui/unikate-logo";

describe("UniKate Logo & Platform Splash Screen", () => {
  it("renders UniKate SVG logo with optional tagline", () => {
    render(<UniKateLogo size="lg" variant="light" showTagline />);
    expect(screen.getByText(/Learn visually\. Verify effortlessly\. Hire fairly\./i)).toBeInTheDocument();
  });

  it("displays splash overlay on initial open and dismisses cleanly", () => {
    vi.useFakeTimers();
    try {
      window.sessionStorage.clear();
      render(<PlatformSplashScreen />);

      const splash = screen.getByRole("status", { name: /opening unikate platform/i });
      expect(splash).toBeInTheDocument();
      expect(screen.getByText(/From Learning to Getting Hired, Unified\./i)).toBeInTheDocument();

      act(() => {
        vi.advanceTimersByTime(1500);
      });

      expect(screen.queryByRole("status", { name: /opening unikate platform/i })).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it("allows instant skip on click", () => {
    window.sessionStorage.clear();
    render(<PlatformSplashScreen />);
    const splash = screen.getByRole("status", { name: /opening unikate platform/i });
    fireEvent.click(splash);
    expect(screen.queryByRole("status", { name: /opening unikate platform/i })).toBeNull();
  });

  it("renders dashboard skeleton and switches interactive skeleton showcase presets", () => {
    render(
      <div>
        <StudentDashboardSkeleton />
        <SkeletonLoaderShowcase />
      </div>
    );

    expect(
      screen.getAllByRole("status", { name: /loading student dashboard/i }).length
    ).toBeGreaterThanOrEqual(1);

    fireEvent.click(screen.getByRole("button", { name: "AI Video Studio" }));
    expect(
      screen.getByRole("status", { name: /loading learning workspace/i })
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Document Vault" }));
    expect(
      screen.getByRole("status", { name: /loading vault workspace/i })
    ).toBeInTheDocument();
  });

  it("toggles site-wide dark theme class and persists preference", () => {
    window.localStorage.clear();
    document.documentElement.classList.remove("dark");
    delete document.documentElement.dataset.theme;

    render(
      <ThemeProvider>
        <ThemeToggle variant="pill" />
      </ThemeProvider>
    );

    const btn = screen.getByRole("button", { name: /switch to dark theme/i });
    expect(btn).toHaveAttribute("aria-pressed", "false");

    fireEvent.click(btn);
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(window.localStorage.getItem("unikate_theme")).toBe("dark");

    fireEvent.click(screen.getByRole("button", { name: /switch to light theme/i }));
    expect(document.documentElement.classList.contains("dark")).toBe(false);
    expect(window.localStorage.getItem("unikate_theme")).toBe("light");
  });
});
