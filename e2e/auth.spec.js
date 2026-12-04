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

  test("isolated student account can sign in and read its own portfolio item", async ({ page }) => {
    await page.goto("/auth");
    await page.locator('input[name="email"]').fill(QA_PERSONAS.student.email);
    await page.locator('input[name="password"]').fill(process.env.E2E_STUDENT_PASSWORD);
    await page.locator('form').locator('button[type="submit"]').click();

    await expect(page).toHaveURL(/dashboard|onboarding/);
    await page.goto("/portfolio");
    await expect(page.getByText("E2E_PRIVATE_STUDENT_PORTFOLIO", { exact: true })).toBeVisible();
  });

  test("isolated parent account cannot see an unlinked student's private portfolio item", async ({ page }) => {
    await page.goto("/auth");
    await page.locator('input[name="email"]').fill(QA_PERSONAS.parent.email);
    await page.locator('input[name="password"]').fill(process.env.E2E_PARENT_PASSWORD);
    await page.locator('form').locator('button[type="submit"]').click();

    await expect(page).toHaveURL(/parent/);
    await expect(page.getByText("E2E_PRIVATE_STUDENT_PORTFOLIO", { exact: true })).toHaveCount(0);
  });

});
