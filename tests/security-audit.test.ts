import fs from "node:fs";
import path from "node:path";
import { NextRequest } from "next/server";
import { describe, expect, it, vi } from "vitest";
import nextConfig from "../next.config";
import { updateSessionAndGuardRoutes } from "@/lib/supabase/proxy";

const rootDir = path.resolve(import.meta.dirname, "..");

function collectFiles(dir: string, ext: string[]): string[] {
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...collectFiles(full, ext));
    } else if (ext.some((e) => entry.name.endsWith(e))) {
      out.push(full);
    }
  }
  return out;
}

describe("Phase 11 security & integration regression checks", () => {
  it("enforces getAuthContext() authentication in every API route handler", () => {
    const apiDir = path.join(rootDir, "src", "app", "api");
    const routeFiles = collectFiles(apiDir, ["route.ts"]);
    expect(routeFiles.length).toBeGreaterThanOrEqual(20);

    for (const file of routeFiles) {
      const content = fs.readFileSync(file, "utf8");
      expect(content).toContain("getAuthContext");
    }
  });

  it("never exposes server-only secrets via NEXT_PUBLIC_ references or unsafe HTML/eval", () => {
    const srcFiles = collectFiles(path.join(rootDir, "src"), [".ts", ".tsx"]);
    for (const file of srcFiles) {
      const content = fs.readFileSync(file, "utf8");
      expect(content).not.toContain("NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY");
      expect(content).not.toContain("NEXT_PUBLIC_GEMINI_API_KEY");
      expect(content).not.toContain("NEXT_PUBLIC_TURN_CREDENTIAL");
      expect(content).not.toContain("dangerouslySetInnerHTML");
      expect(content).not.toMatch(/\beval\s*\(/);
    }
  });

  it("configures HTTP security headers in next.config.ts", async () => {
    expect(typeof nextConfig.headers).toBe("function");
    const headerRules = await nextConfig.headers!();
    const flatHeaders = headerRules.flatMap((r) => r.headers);
    const keys = flatHeaders.map((h) => h.key.toLowerCase());

    expect(keys).toContain("x-content-type-options");
    expect(keys).toContain("x-frame-options");
    expect(keys).toContain("referrer-policy");
    expect(keys).toContain("permissions-policy");
  });

  it("redirects unauthenticated protected portal and interview requests in proxy.ts", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "");

    for (const target of [
      "/student",
      "/recruiter",
      "/onboarding",
      "/interview/00000000-0000-0000-0000-000000000001",
    ]) {
      const req = new NextRequest(`http://localhost:3000${target}`);
      const res = await updateSessionAndGuardRoutes(req);
      expect(res.status).toBe(307);
      expect(res.headers.get("location")).toContain("/sign-in");
    }

    vi.unstubAllEnvs();
  });

  it("keeps quiz_question_answers revoked from client roles in migration 0011", () => {
    const grantsSql = fs.readFileSync(
      path.join(
        rootDir,
        "supabase",
        "migrations",
        "0011_grants_and_permissions.sql"
      ),
      "utf8"
    );
    expect(grantsSql).toMatch(
      /REVOKE ALL ON TABLE public\.quiz_question_answers FROM anon, authenticated;/i
    );
  });
});
