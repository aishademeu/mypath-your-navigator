import { test, expect } from "@playwright/test";

// These are synthetic QA personas, not real student/parent accounts.
// The tests stop at client-side validation and never create Supabase users.
const QA_PERSONAS = {
  student: { email: "student.qa@mypath.invalid", name: "Student QA" },
  parent: { email: "parent.qa@mypath.invalid", name: "Parent QA" },
};

test.describe("MyPath authentication — isolated QA personas", () => {
  test("student signup validates age and required fields before any auth request", async ({ page }) => {
    let signupRequests = 0;
    page.on("request", (request) => {
      if (request.url().includes("/auth/v1/signup")) signupRequests += 1;
    });

    await page.goto("/auth?mode=signup");
    await expect(page.locator('input[name="age"]')).toBeVisible();

    await page.locator('input[name="name"]').fill(QA_PERSONAS.student.name);
    await page.locator('input[name="email"]').fill(QA_PERSONAS.student.email);
    await page.locator('input[name="password"]').fill("ValidPass123");
    await page.locator('input[name="age"]').fill("12");
    await page.locator('input[name="grade"]').fill("8");
    await page.locator('input[name="country"]').fill("Kazakhstan");
    await page.locator('form').locator('button[type="submit"]').click();

    await expect(page.locator('input[name="age"]').locator("xpath=..").locator(".text-destructive")).toBeVisible();
    expect(signupRequests).toBe(0);
  });

  test("parent signup shows parent-specific fields and rejects weak password locally", async ({ page }) => {
    let signupRequests = 0;
    page.on("request", (request) => {
      if (request.url().includes("/auth/v1/signup")) signupRequests += 1;
    });

    await page.goto("/auth?mode=signup");
    await page.locator("button").filter({ hasText: /parent/i }).first().click();

    await expect(page.locator('input[name="age"]')).toHaveCount(0);
    await expect(page.locator('input[name="grade"]')).toHaveCount(0);
    await expect(page.locator('input[name="country"]')).toBeVisible();

    await page.locator('input[name="name"]').fill(QA_PERSONAS.parent.name);
    await page.locator('input[name="email"]').fill(QA_PERSONAS.parent.email);
    await page.locator('input[name="password"]').fill("weak");
    await page.locator('input[name="country"]').fill("Kazakhstan");
    await page.locator('form').locator('button[type="submit"]').click();

    await expect(page.locator('input[name="password"]').locator("xpath=..").locator(".text-destructive")).toBeVisible();
    expect(signupRequests).toBe(0);
  });

  test("login rejects malformed email before contacting Supabase Auth", async ({ page }) => {
    let authRequests = 0;
    page.on("request", (request) => {
      if (request.url().includes("/auth/v1/token")) authRequests += 1;
    });

    await page.goto("/auth");
    await page.locator('input[name="email"]').fill("not-an-email");
    await page.locator('input[name="password"]').fill("any-password");
    await page.locator('form').locator('button[type="submit"]').click();

    await expect(page.locator('input[name="email"]').locator("xpath=..").locator(".text-destructive")).toBeVisible();
    expect(authRequests).toBe(0);
  });
  test("student QA persona sends validated student metadata to the mocked Auth endpoint", async ({ page }) => {
    let signupPayload;
    await page.route("**/auth/v1/signup", async (route) => {
      signupPayload = route.request().postDataJSON();
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          id: "11111111-1111-4111-8111-111111111111",
          aud: "authenticated",
          role: "authenticated",
          email: QA_PERSONAS.student.email,
          app_metadata: { provider: "email", providers: ["email"] },
          user_metadata: signupPayload.data,
          identities: [],
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        }),
      });
    });

    await page.goto("/auth?mode=signup");
    await page.locator('input[name="name"]').fill(QA_PERSONAS.student.name);
    await page.locator('input[name="email"]').fill(QA_PERSONAS.student.email);
    await page.locator('input[name="password"]').fill("ValidPass123");
    await page.locator('input[name="age"]').fill("14");
    await page.locator('input[name="grade"]').fill("8");
    await page.locator('input[name="country"]').fill("Kazakhstan");
    await page.locator('form').locator('button[type="submit"]').click();

    await expect(page.locator("body")).toContainText(/email/i);
    expect(signupPayload.data).toMatchObject({
      requested_account_type: "student",
      age: "14",
      grade: "8",
      country: "Kazakhstan",
    });
  });

  test("parent QA persona sends parent registration metadata to the mocked Auth endpoint", async ({ page }) => {
    let signupPayload;
    await page.route("**/auth/v1/signup", async (route) => {
      signupPayload = route.request().postDataJSON();
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          id: "22222222-2222-4222-8222-222222222222",
          aud: "authenticated",
          role: "authenticated",
          email: QA_PERSONAS.parent.email,
          app_metadata: { provider: "email", providers: ["email"] },
          user_metadata: signupPayload.data,
          identities: [],
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        }),
      });
    });

    await page.goto("/auth?mode=signup");
    await page.locator("button").filter({ hasText: /parent/i }).first().click();
    await page.locator('input[name="name"]').fill(QA_PERSONAS.parent.name);
    await page.locator('input[name="email"]').fill(QA_PERSONAS.parent.email);
    await page.locator('input[name="password"]').fill("ParentPass123");
    await page.locator('input[name="country"]').fill("Kazakhstan");
    await page.locator('form').locator('button[type="submit"]').click();

    await expect(page.locator("body")).toContainText(/email/i);
    expect(signupPayload.data).toMatchObject({
      requested_account_type: "parent",
      country: "Kazakhstan",
    });
    expect(signupPayload.data).not.toHaveProperty("age");
  });

});
