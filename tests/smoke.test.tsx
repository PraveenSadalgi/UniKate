import { afterEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { cn } from "@/lib/utils";
import { getPublicEnv, getServerEnv } from "@/lib/env";

describe("Phase 1 baseline utilities", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("merges Tailwind classes cleanly with cn()", () => {
    expect(cn("px-2 py-1", "px-4")).toBe("py-1 px-4");
  });

  it("renders React components in jsdom", () => {
    render(<div data-testid="unikate-smoke">UniKate Ready</div>);
    expect(screen.getByTestId("unikate-smoke")).toHaveTextContent("UniKate Ready");
  });

  it("validates public environment variables", () => {
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "http://localhost:3000");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "anon-key");

    const env = getPublicEnv();
    expect(env.NEXT_PUBLIC_SUPABASE_URL).toBe("https://example.supabase.co");
    expect(env.NEXT_PUBLIC_STUN_URLS).toBe("stun:stun.l.google.com:19302");
  });

  it("rejects calling getServerEnv() inside browser runtime", () => {
    expect(() => getServerEnv()).toThrow(
      "getServerEnv() must only be called on the server."
    );
  });
});
