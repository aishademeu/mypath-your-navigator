import { test, expect } from "@playwright/test";

// Synthetic QA personas are created only in the isolated local Supabase stack.
const QA_PERSONAS = {
  student: { email: "student.qa@example.com", name: "Student QA" },
  parent: { email: "parent.qa@example.com", name: "Parent QA" },
};

test.beforeEach(async ({ page }) => {
  // Bypass the first-visit language chooser so each test starts at its target route.
  await page.addInitScript(() => window.localStorage.setItem("mypath.lang", "en"));
});

async function signIn(page, email, password) {
  await page.addInitScript(() => window.localStorage.setItem("mypath.lang", "en"));
  await page.goto("/auth");
  await page.waitForLoadState("networkidle");
  const emailInput = page.locator('input[name="email"]');
  const passwordInput = page.locator('input[name="password"]');
  await expect(emailInput).toBeVisible();
  await expect(passwordInput).toBeVisible();
  await emailInput.fill(email);
  await passwordInput.fill(password);

  const authResponse = page.waitForResponse(
    (response) =>
      response.url().includes("/auth/v1/token") &&
      response.request().method() === "POST",
    { timeout: 20000 },
  );
  await page.locator("form").locator('button[type="submit"]').click();
  await authResponse;
  await expect(page).not.toHaveURL(/\/auth(?:\?|$)/, { timeout: 15000 });
}

test.describe("MyPath authentication — isolated QA personas", () => {
  test("student signup validates age and required fields before any auth request", async ({ page }) => {
    let signupRequests = 0;
    page.on("request", (request) => {
      if (request.url().includes("/auth/v1/signup")) signupRequests += 1;
    });

    await page.goto("/auth?mode=signup");
    await page.waitForLoadState("networkidle");
    await expect(page.locator('input[name="age"]')).toBeVisible();

    await page.locator('input[name="name"]').fill(QA_PERSONAS.student.name);
    await page.locator('input[name="email"]').fill(QA_PERSONAS.student.email);
    await page.locator('input[name="password"]').fill("ValidPass123");
    await page.locator('input[name="age"]').fill("12");
    await page.locator('input[name="grade"]').fill("8");
    const countryInput = page.locator('input[name="country"]');
    await expect(countryInput).toBeVisible();
    await countryInput.fill("Kazakhstan");
    await page.locator("form").locator('button[type="submit"]').click();

    await expect(page.locator('label:has(input[name="age"]) span.text-destructive')).toBeVisible();
    expect(signupRequests).toBe(0);
  });

  test("parent signup shows parent-specific fields and rejects weak password locally", async ({ page }) => {
    let signupRequests = 0;
    page.on("request", (request) => {
      if (request.url().includes("/auth/v1/signup")) signupRequests += 1;
    });

    await page.goto("/auth?mode=signup");
    await page.waitForLoadState("networkidle");
    await expect(page.locator('input[name="age"]')).toBeVisible();
    await page.getByRole("button", { name: "Parent / Guardian", exact: true }).click();
    await expect(page.locator('input[name="age"]')).toHaveCount(0);
    await expect(page.locator('input[name="grade"]')).toHaveCount(0);
    await expect(page.locator('input[name="country"]')).toBeVisible();

    await page.locator('input[name="name"]').fill(QA_PERSONAS.parent.name);
    await page.locator('input[name="email"]').fill(QA_PERSONAS.parent.email);
    await page.locator('input[name="password"]').fill("weak");
    await page.locator('input[name="country"]').fill("Kazakhstan");
    await page.locator("form").locator('button[type="submit"]').click();

    await expect(page.locator('label:has(input[name="password"]) span.text-destructive')).toBeVisible();
    expect(signupRequests).toBe(0);
  });

  test("login rejects malformed email before contacting Supabase Auth", async ({ page }) => {
    let authRequests = 0;
    page.on("request", (request) => {
      if (request.url().includes("/auth/v1/token")) authRequests += 1;
    });

    await page.goto("/auth");
    await page.waitForLoadState("networkidle");
    await page.locator('input[name="email"]').fill("not-an-email");
    await page.locator('input[name="password"]').fill("any-password");
    await page.locator("form").locator('button[type="submit"]').click();

    await expect(page.locator('input[name="email"]')).toHaveJSProperty("validity.typeMismatch", true);
    expect(authRequests).toBe(0);
  });

  test("isolated student account can sign in and read its own portfolio item", async ({ page }) => {
    await signIn(page, QA_PERSONAS.student.email, process.env.E2E_STUDENT_PASSWORD);
    await expect(page).toHaveURL(/dashboard|onboarding|welcome|parent/);
    await page.goto("/portfolio");
    await expect(page.getByText("E2E_PRIVATE_STUDENT_PORTFOLIO", { exact: true })).toBeVisible();
  });

  test("student can upload private evidence, download it with a signed URL, and reject malformed files", async ({ page }) => {
    await signIn(page, QA_PERSONAS.student.email, process.env.E2E_STUDENT_PASSWORD);
    await page.goto("/portfolio");

    const portfolioItem = page.locator("li").filter({
      hasText: "E2E_PRIVATE_STUDENT_PORTFOLIO",
    }).first();
    await expect(portfolioItem).toBeVisible();
    const fileInput = portfolioItem.locator('input[type="file"]');

    await fileInput.setInputFiles({
      name: "E2E_INVALID_EVIDENCE.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from("This is not a PDF document"),
    });
    await expect(page.getByRole("status")).toContainText(
      /Upload failed|Не удалось загрузить файл|Файлды жүктеу сәтсіз/i,
    );
    await expect(
      portfolioItem.getByRole("button", { name: /E2E_INVALID_EVIDENCE\.pdf/ }),
    ).toHaveCount(0);

    const validPdf = Buffer.from(
      "%PDF-1.7\n1 0 obj\n<< /Type /Catalog >>\nendobj\nstartxref\n0\n%%EOF\n",
    );
    await fileInput.setInputFiles({
      name: "E2E_VALID_EVIDENCE.pdf",
      mimeType: "application/pdf",
      buffer: validPdf,
    });

    const evidenceButton = portfolioItem.getByRole("button", {
      name: /E2E_VALID_EVIDENCE\.pdf.*Private file/i,
    });
    await expect(evidenceButton).toBeVisible({ timeout: 20000 });

    const signedUrlResponsePromise = page.waitForResponse((response) =>
      response.url().includes("/storage/v1/object/sign/evidence/") &&
      response.request().method() === "POST",
    );
    await evidenceButton.click();
    const signedUrlResponse = await signedUrlResponsePromise;
    expect(signedUrlResponse.ok()).toBeTruthy();
    const signedUrlPayload = await signedUrlResponse.json();
    const signedPath = signedUrlPayload.signedURL ?? signedUrlPayload.signedUrl;
    expect(signedPath).toBeTruthy();
    const signedUrl = new URL(signedPath, process.env.SUPABASE_URL).toString();
    expect(signedUrl).toContain("/storage/v1/object/sign/evidence/");
    const downloadResponse = await page.request.get(signedUrl);
    expect(downloadResponse.ok()).toBeTruthy();
    expect(await downloadResponse.body()).toEqual(validPdf);
  });

  test("isolated parent account cannot see an unlinked student's private portfolio item", async ({ page }) => {
    await signIn(page, QA_PERSONAS.parent.email, process.env.E2E_PARENT_PASSWORD);
    await page.goto("/parent");
    await expect(page.getByText("E2E_PRIVATE_STUDENT_PORTFOLIO", { exact: true })).toHaveCount(0);
  });

  test("student can track an application, change status, and add a task", async ({ page }) => {
    await signIn(page, QA_PERSONAS.student.email, process.env.E2E_STUDENT_PASSWORD);
    await expect(page).toHaveURL(/dashboard|onboarding|welcome|parent/);
    await page.goto("/my-plan");

    const application = page.getByRole("button", { name: /ISSAI High School AI Research Fellowship/i });
    await expect(application).toBeVisible();
    await application.click();

    const taskInput = page.getByPlaceholder("e.g. Write research essay");
    await taskInput.fill("E2E_TASK_PREPARE_RESEARCH_ESSAY");
    await page.getByLabel(/due date/i).fill("2027-01-15");
    await page.getByRole("button", { name: /add task/i }).click();
    const createdTask = page.getByText("E2E_TASK_PREPARE_RESEARCH_ESSAY", { exact: true });
    await expect(createdTask).toBeVisible();
    await expect(createdTask.locator("..")).toContainText("Jan 15, 2027");

    await page.getByRole("button", { name: "Planning", exact: true }).last().click();
    await expect(page.getByText("Planning", { exact: true }).first()).toBeVisible();
  });

  test("Pro Growth Studio creates strategy, audits portfolio, checks eligibility, and saves readiness", async ({ page }) => {
    await signIn(page, QA_PERSONAS.student.email, process.env.E2E_STUDENT_PASSWORD);
    await page.goto("/growth-studio");

    await page.getByRole("button", { name: /generate \/ refresh plan/i }).click();
    await expect(page.getByText("90-day growth strategy", { exact: true })).toBeVisible();
    await expect(page.getByText(/Week 1:/)).toBeVisible();

    await page.getByRole("button", { name: /run portfolio audit/i }).click();
    await expect(page.getByText(/audit reviews portfolio completeness/i)).toBeVisible();

    await page.locator("main select").first().selectOption({ label: "ISSAI High School AI Research Fellowship" });
    await page.getByRole("button", { name: /check eligibility/i }).click();
    await expect(page.getByText("not eligible", { exact: true })).toBeVisible();

    await page.getByRole("button", { name: /save progress snapshot/i }).click();
    await expect(page.getByText(/100|[0-9]+\/100/).first()).toBeVisible();
  });

  test("school sharing requires student consent and can be revoked", async ({ browser }) => {
    const studentContext = await browser.newContext();
    const educatorContext = await browser.newContext();
    const studentPage = await studentContext.newPage();
    const educatorPage = await educatorContext.newPage();
    try {
      await signIn(educatorPage, QA_PERSONAS.parent.email, process.env.E2E_PARENT_PASSWORD);
      await educatorPage.goto("/school");
      await expect(educatorPage.locator("main select option", { hasText: "E2E Test School Workspace" })).toHaveCount(1);
      await educatorPage.locator("main select").first().selectOption({ label: "E2E Test School Workspace" });
      await educatorPage.getByRole("button", { name: /create student invite/i }).click();
      const invite = educatorPage.getByText(/^MP-SCHOOL-[A-HJ-NP-Z2-9]{24}$/);
      await expect(invite).toBeVisible();
      const code = await invite.innerText();

      await signIn(studentPage, QA_PERSONAS.student.email, process.env.E2E_STUDENT_PASSWORD);
      await studentPage.goto("/school");
      await studentPage.locator('input[placeholder="MP-SCHOOL-…"]').fill(code);
      await studentPage.getByRole("button", { name: /review permissions and share/i }).click();
      await expect(studentPage.getByRole("status")).toContainText(/permission saved|разрешение сохранено|рұқсат сақталды/i);

      await educatorPage.reload();
      await educatorPage.goto("/school");
      await educatorPage.locator("main select").first().selectOption({ label: "E2E Test School Workspace" });
      await expect(educatorPage.getByText(/Student #1/i)).toBeVisible();

      await studentPage.reload();
      await studentPage.getByRole("button", { name: /revoke access/i }).click();
      await expect(studentPage.getByRole("status")).toContainText(/access revoked|доступ отозван|қолжетімділік қайтарылды/i);
      await educatorPage.reload();
      await educatorPage.goto("/school");
      await educatorPage.locator("main select").first().selectOption({ label: "E2E Test School Workspace" });
      await expect(educatorPage.getByText(/Student #1/i)).toHaveCount(0);
    } finally {
      await studentContext.close();
      await educatorContext.close();
    }
  });

  test("student consent grants parent overview and revocation removes it", async ({ browser }) => {
    const studentContext = await browser.newContext();
    const parentContext = await browser.newContext();
    const studentPage = await studentContext.newPage();
    const parentPage = await parentContext.newPage();

    try {
      await signIn(studentPage, QA_PERSONAS.student.email, process.env.E2E_STUDENT_PASSWORD);
      await expect(studentPage).toHaveURL(/dashboard|onboarding|welcome|parent/);
      await studentPage.goto("/profile");
      await studentPage.getByRole("button", { name: /create code/i }).click();

      const invite = studentPage.getByText(/^MP-[A-HJ-NP-Z2-9]{16}$/);
      await expect(invite).toBeVisible();
      const inviteCode = await invite.innerText();

      await signIn(parentPage, QA_PERSONAS.parent.email, process.env.E2E_PARENT_PASSWORD);
      await parentPage.goto("/parent");
      await parentPage.locator("form").locator("input").fill(inviteCode);
      await parentPage.locator("form").locator('button[type="submit"]').click();
      await expect(parentPage.getByText(/approval/i).first()).toBeVisible();

      await studentPage.reload();
      await expect(studentPage.getByText(QA_PERSONAS.parent.email)).toBeVisible();
      await studentPage.getByRole("button", { name: /approve/i }).click();
      await expect(studentPage.getByRole("status")).toContainText(/approved/i);

      await parentPage.reload();
      await expect(parentPage.getByText("E2E_PRIVATE_STUDENT_PORTFOLIO", { exact: true })).toBeVisible();

      studentPage.once("dialog", (dialog) => dialog.accept());
      await studentPage.getByRole("button", { name: /revoke access/i }).click();
      await expect(studentPage.getByRole("status")).toContainText(/revoked/i);

      await parentPage.reload();
      await expect(parentPage.getByText("E2E_PRIVATE_STUDENT_PORTFOLIO", { exact: true })).toHaveCount(0);
    } finally {
      await studentContext.close();
      await parentContext.close();
    }
  });
});
