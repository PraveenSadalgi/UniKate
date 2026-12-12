import { describe, expect, it, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { FolderLock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/form-primitives";
import { EmptyState, StatCard } from "@/components/ui/dashboard-primitives";
import { PublicNavbar } from "@/components/layout/public-navbar";
import { PortalShell } from "@/components/layout/portal-shell";
import { NotificationsFeedClient } from "@/components/layout/notifications-feed-client";
import { RECRUITER_NAV_ITEMS, STUDENT_NAV_ITEMS } from "@/lib/navigation";

const mockPush = vi.fn();
const mockRefresh = vi.fn();

vi.mock("next/navigation", () => ({
  usePathname: () => "/student",
  useRouter: () => ({ push: mockPush, refresh: mockRefresh }),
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

  it("includes all required Student and Recruiter navigation routes", () => {
    expect(STUDENT_NAV_ITEMS).toHaveLength(10);
    expect(RECRUITER_NAV_ITEMS).toHaveLength(11);
    expect(STUDENT_NAV_ITEMS.map((i) => i.label)).toContain("AI Learning Studio");
    expect(RECRUITER_NAV_ITEMS.map((i) => i.label)).toContain("Live Interview Queue");
  });

  it("renders PortalShell with unread notifications badge and role info", () => {
    render(
      <PortalShell
        portalLabel="Student Portal"
        workspaceTitle="Aarav Sharma"
        userName="Aarav Sharma"
        userEmail="aarav@college.edu"
        roleBadge="Student"
        unreadNotifications={3}
        notificationsHref="/student/notifications"
        navItems={STUDENT_NAV_ITEMS}
      >
        <div>Portal Body Content</div>
      </PortalShell>
    );

    expect(screen.getByText("Portal Body Content")).toBeInTheDocument();
    expect(screen.getAllByText("3").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByRole("link", { name: "Academic Vault" })).toHaveAttribute(
      "href",
      "/student/vault"
    );
  });

  it("renders clickable notifications with remove action", async () => {
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(new Response(JSON.stringify({ ok: true }), { status: 200 }));

    render(
      <NotificationsFeedClient
        fallbackHref="/student"
        initialItems={[
          {
            id: "n-1",
            user_id: "u-1",
            type: "interview_scheduled",
            title: "Interview Scheduled",
            body: "Join waiting room on time.",
            action_url: "/student/interviews",
            metadata: {},
            is_read: false,
            read_at: null,
            created_at: "2026-12-11T10:00:00.000Z",
          },
        ]}
      />
    );

    fireEvent.click(screen.getByText("Interview Scheduled"));
    expect(mockPush).toHaveBeenCalledWith("/student/interviews");

    fireEvent.click(
      screen.getByRole("button", { name: /Remove notification Interview Scheduled/i })
    );
    expect(fetchSpy).toHaveBeenCalledWith("/api/notifications/n-1", {
      method: "DELETE",
    });

    fetchSpy.mockRestore();
  });
});
