import { expect, test } from "@playwright/test";

test.describe("UniKate public routes, auth guards & API protection", () => {
  test("public marketing pages render headings and security headers", async ({
    page,
  }) => {
    const response = await page.goto("/");
    expect(response).not.toBeNull();
    expect(response?.headers()["x-content-type-options"]).toBe("nosniff");
    expect(response?.headers()["x-frame-options"]).toBe("DENY");
    await expect(
      page.getByRole("heading", { name: /From Learning to Getting Hired/i })
    ).toBeVisible();

    for (const path of [
      "/features",
      "/how-it-works",
      "/for-students",
      "/for-companies",
      "/about",
      "/sign-in",
      "/sign-up",
    ]) {
      const res = await page.goto(path);
      expect(res?.status()).toBeLessThan(400);
    }
  });

  test("unauthenticated visitors are redirected away from protected portals and interview rooms", async ({
    page,
  }) => {
    for (const protectedPath of [
      "/student",
      "/recruiter",
      "/onboarding",
      "/interview/00000000-0000-0000-0000-000000000001",
    ]) {
      await page.goto(protectedPath);
      await expect(page).toHaveURL(/\/sign-in/);
    }
  });

  test("protected API endpoints reject unauthenticated callers with 401", async ({
    request,
  }) => {
    const endpoints = [
      "/api/auth/session",
      "/api/documents",
      "/api/learning/requests",
      "/api/student/interviews",
      "/api/recruiter/interviews",
      "/api/interviews/00000000-0000-0000-0000-000000000001/ice-config",
    ];

    for (const endpoint of endpoints) {
      const res = await request.get(endpoint);
      expect(res.status()).toBe(401);
    }
  });
});
