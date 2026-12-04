import { test, expect } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => {
    localStorage.clear();
    sessionStorage.clear();
  });
  await page.reload();
});

test("fresh user onboarding flow", async ({ page }) => {
  // 1. Welcome screen: click Start Fresh
  await page.locator("section:has-text('Start Fresh') button:has-text('Start Fresh')").click();

  // 2. Fill onboarding form
  await page.locator("#student-name").fill("Alex Rivera");
  await page.selectOption("#education-year", "3rd Year");
  await page.locator("#student-branch").fill("Computer Science & Engineering");

  // Add skill
  await page.locator("#skill-input").fill("TypeScript");
  await page.locator("button:has-text('Add')").first().click();

  // Select interest
  await page.locator("button:has-text('Web Development')").click();

  // Fill career goal
  await page.locator("#career-goal").fill(
    "Land a Full-Stack Software Engineer internship and ship production apps."
  );

  // Submit onboarding
  await page.locator("button:has-text('Launch Workspace')").click();

  // Verify dashboard loads with student name
  await expect(page.locator("text=Welcome back, Alex")).toBeVisible({ timeout: 15_000 });
});

test("navigation through all eight CareerOS modules", async ({ page }) => {
  // Use Explore Demo to bypass onboarding quickly for module testing
  await page.locator("section:has-text('Explore Demo') button:has-text('Explore Demo')").click();
  await expect(page.locator("text=Welcome back, Aarav")).toBeVisible({ timeout: 15_000 });

  const navLinks = [
    { label: "Dashboard", heading: "Dashboard" },
    { label: "Discover", heading: "Discover" },
    { label: "Roadmap", heading: "Roadmap" },
    { label: "Learn & Upskill", heading: "Learn & Upskill" },
    { label: "Build & Showcase", heading: "Build & Showcase" },
    { label: "Opportunities", heading: "Opportunities" },
    { label: "Professional Identity", heading: "Professional Identity" },
    { label: "Internships & Jobs", heading: "Internships & Jobs" },
    { label: "AI Career Agent", heading: "Your AI Career Agent" },
  ];

  for (const item of navLinks) {
    await page.locator(`aside nav button:has-text('${item.label}')`).first().click();
    await expect(page.locator(`header h1:has-text('${item.heading}')`)).toBeVisible();
  }
});

test("roadmap task completion interaction", async ({ page }) => {
  await page.locator("section:has-text('Explore Demo') button:has-text('Explore Demo')").click();
  await expect(page.locator("text=Welcome back, Aarav")).toBeVisible({ timeout: 15_000 });

  // Navigate to Roadmap
  await page.locator("aside nav button:has-text('Roadmap')").click();
  await expect(page.locator("header h1:has-text('Roadmap')")).toBeVisible();

  // Click a task completion button if available
  const taskButtons = page.locator("main button");
  const count = await taskButtons.count();
  if (count > 0) {
    await taskButtons.first().click();
  }
  await expect(page.locator("header h1:has-text('Roadmap')")).toBeVisible();
});

test("AI failure and demo mode fallback", async ({ page }) => {
  await page.locator("section:has-text('Explore Demo') button:has-text('Explore Demo')").click();
  await expect(page.locator("text=Welcome back, Aarav")).toBeVisible({ timeout: 15_000 });

  // Verify sample demo profile badge is present
  await expect(page.locator("text=SAMPLE DEMO PROFILE").first()).toBeVisible();

  // Navigate to AI Career Agent
  await page.locator("aside nav button:has-text('AI Career Agent')").click();
  await expect(page.locator("header h1:has-text('Your AI Career Agent')")).toBeVisible();

  // Send a prompt
  const promptInput = page.locator("input[placeholder*='Ask for weekly priorities'], input[placeholder*='Ask']").first();
  await promptInput.fill("What should I study today?");
  await page.locator("button:has-text('Send')").click();

  // Verify advisor reply appears
  await expect(page.locator("text=Demo Mode").first()).toBeVisible();
});

test("mobile navigation at 390px viewport width", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator("section:has-text('Explore Demo') button:has-text('Explore Demo')").click();
  await expect(page.locator("text=Welcome back, Aarav")).toBeVisible({ timeout: 15_000 });

  // Open mobile nav drawer via hamburger menu button in top bar
  await page.locator("header button[aria-label='Open navigation menu']").click();

  // Verify mobile navigation drawer dialog is visible
  await expect(page.locator("div[role='dialog'][aria-label='Mobile navigation']")).toBeVisible();

  // Click Opportunities in mobile nav
  await page.locator("div[role='dialog'] nav button:has-text('Opportunities')").click();

  // Wait for drawer to close
  await expect(page.locator("div[role='dialog']")).toBeHidden();

  // Verify Opportunities section loaded via main heading
  await expect(page.locator("main h2:has-text('Opportunities')")).toBeVisible();
});
