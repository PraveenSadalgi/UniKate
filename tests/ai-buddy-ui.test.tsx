import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { StudentAiProfileAssistant } from "@/components/student/student-ai-profile-assistant";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));

describe("StudentAiProfileAssistant UI", () => {
  it("anchors the doodle at bottom-right and closes when clicking outside", () => {
    render(
      <div>
        <div data-testid="outside-area">Outside form area</div>
        <StudentAiProfileAssistant />
      </div>
    );

    const launcher = screen.getByRole("button", { name: /toggle ai profile buddy/i });
    expect(launcher.parentElement?.className).toContain("bottom-5");
    expect(launcher.parentElement?.className).toContain("right-5");
    expect(screen.queryByRole("dialog")).toBeNull();

    fireEvent.click(launcher);
    const dialog = screen.getByRole("dialog", { name: /unibot ai profile assistant/i });
    expect(dialog.className).toContain("bottom-24");
    expect(dialog.className).toContain("right-5");

    // Clicking inside the dialog keeps it open
    fireEvent.pointerDown(dialog);
    expect(screen.getByRole("dialog")).toBeTruthy();

    // Clicking outside closes the chatbot
    fireEvent.pointerDown(screen.getByTestId("outside-area"));
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});
