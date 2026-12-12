import { describe, expect, it, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { FolderLock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/form-primitives";
import { EmptyState, StatCard } from "@/components/ui/dashboard-primitives";
import { PublicNavbar } from "@/components/layout/public-navbar";
import { PortalShell } from "@/components/layout/portal-shell";
import { ThemePreferenceCard } from "@/components/layout/theme-preference-card";
import { ThemeProvider } from "@/components/layout/theme-provider";
import { RECRUITER_NAV_ITEMS, STUDENT_NAV_ITEMS } from "@/lib/navigation";

vi.mock("next/navigation", () => ({
  usePathname: () => "/student",
}));

describe("Phase 4 UI design system & portal layouts", () => {
  it("renders design system primitives with accessible attributes", () => {
    render(
      <div>
        <Button>Save Changes</Button>
        <Badge variant="success">Active</Badge>
        <Progress value={72} label="Profile completion" />
        <StatCard label="Documents" value={4} icon={FolderLock} />
        <EmptyState
          icon={FolderLock}
          title="No files"
          description="Upload a document"
          actionLabel="Upload"
          actionHref="/student/vault"
        />
      </div>
    );

    expect(screen.getByRole("button", { name: "Save Changes" })).toBeInTheDocument();
    expect(screen.getByText("Active")).toBeInTheDocument();
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "72");
    expect(screen.getByText("Documents")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Upload" })).toHaveAttribute(
      "href",
      "/student/vault"
    );
  });

  it("renders public navbar links and toggles mobile navigation", () => {
    render(<PublicNavbar />);
    expect(screen.getByRole("link", { name: "Features" })).toHaveAttribute(
      "href",
      "/features"
    );
    expect(screen.getByRole("link", { name: "For Companies" })).toHaveAttribute(
      "href",
      "/for-companies"
    );

    const toggle = screen.getByRole("button", { name: "Toggle navigation menu" });
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");
  });

  it("applies and saves a selected theme preference", () => {
    localStorage.clear();
    vi.stubGlobal(
      "matchMedia",
      vi.fn(() => ({
        matches: false,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      }))
    );

    render(
      <ThemeProvider>
        <ThemePreferenceCard />
      </ThemeProvider>
    );

    const darkOption = screen.getByRole("radio", { name: /dark/i });
    fireEvent.click(darkOption);

    expect(darkOption).toBeChecked();
    expect(document.documentElement).toHaveAttribute("data-theme", "dark");
    expect(localStorage.getItem("unikate-theme")).toBe("dark");
    vi.unstubAllGlobals();
  });

  it("includes all required Student and Recruiter navigation routes", () => {
    expect(STUDENT_NAV_ITEMS).toHaveLength(10);
    expect(RECRUITER_NAV_ITEMS).toHaveLength(12);
    expect(STUDENT_NAV_ITEMS.map((i) => i.label)).toContain("AI Learning Studio");
    expect(RECRUITER_NAV_ITEMS.map((i) => i.label)).toContain("Live Interview Queue");
  });

  it("renders PortalShell with unread notifications and a single workspace identity", () => {
    render(
      <PortalShell
        portalLabel="Student Portal"
        workspaceTitle="Aarav Sharma"
        userName="Aarav Sharma"
        userEmail="aarav@college.edu"
        unreadNotifications={3}
        notificationsHref="/student/notifications"
        navItems={STUDENT_NAV_ITEMS}
      >
        <div>Portal Body Content</div>
      </PortalShell>
    );

    expect(screen.getByText("Portal Body Content")).toBeInTheDocument();
    expect(screen.getAllByText("Aarav Sharma")).toHaveLength(1);
    expect(screen.getAllByText("3").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByRole("link", { name: "Academic Vault" })).toHaveAttribute(
      "href",
      "/student/vault"
    );
  });

  it("does not render a student/recruiter role switch or theme selector", () => {
    render(
      <PortalShell
        portalLabel="Student Portal"
        workspaceTitle="Aarav Sharma"
        userName="Aarav Sharma"
        userEmail="aarav@college.edu"
        unreadNotifications={0}
        notificationsHref="/student/notifications"
        navItems={STUDENT_NAV_ITEMS}
      >
        <div>Student Workspace</div>
      </PortalShell>
    );

    expect(screen.queryByRole("navigation", { name: "Switch portal" })).not.toBeInTheDocument();
    expect(screen.queryByRole("combobox", { name: "Theme" })).not.toBeInTheDocument();
  });

  it("shows recruiter shortcuts and opens an accessible mobile drawer", () => {
    render(
      <PortalShell
        portalLabel="Recruiter Portal"
        workspaceTitle="UniKate"
        userName="Aarav Sharma"
        userEmail="aarav@company.edu"
        unreadNotifications={0}
        notificationsHref="/recruiter/notifications"
        navItems={RECRUITER_NAV_ITEMS}
      >
        <div>Recruiter Workspace</div>
      </PortalShell>
    );

    expect(screen.getByRole("link", { name: "Create a campus drive" })).toHaveAttribute(
      "href",
      "/recruiter/jobs"
    );
    expect(screen.getByRole("link", { name: "Review candidates" })).toHaveAttribute(
      "href",
      "/recruiter/candidates"
    );

    fireEvent.click(screen.getByRole("button", { name: "Open navigation menu" }));
    expect(screen.getByRole("dialog", { name: "Portal navigation" })).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole("button", { name: "Close navigation" })[0]);
    expect(screen.queryByRole("dialog", { name: "Portal navigation" })).not.toBeInTheDocument();
  });
});
