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

test("roadmap task completion and persistence after reload", async ({ page }) => {
  await page.locator("section:has-text('Explore Demo') button:has-text('Explore Demo')").click();
  await expect(page.locator("text=Welcome back, Aarav")).toBeVisible({ timeout: 15_000 });

  // Navigate to Roadmap
  await page.locator("aside nav button:has-text('Roadmap')").click();
  await expect(page.locator("main h2:has-text('Career Roadmap')")).toBeVisible();

  // Read initial completed task count from progress summary
  const summaryLocator = page.locator("main p:has-text('milestones complete')");
  await expect(summaryLocator).toBeVisible();
  const initialSummary = (await summaryLocator.textContent()) ?? "";
  const initialMatch = initialSummary.match(/(\d+)\s+completed/);
  expect(initialMatch).not.toBeNull();
  const initialCompleted = Number(initialMatch![1]);

  // Pick a pending task (span without line-through) inside milestone task lists
  const pendingTaskButton = page
    .locator("main section ul li button")
    .filter({ has: page.locator("span:not(.line-through)") })
    .first();
  await expect(pendingTaskButton).toBeVisible();
  const taskLabel = ((await pendingTaskButton.locator("span").textContent()) ?? "").trim();
  expect(taskLabel.length).toBeGreaterThan(0);

  // Toggle task to completed
  await pendingTaskButton.click();

  // Verify UI updated immediately
  const toggledTaskSpan = page
    .locator("main section ul li button")
    .filter({ hasText: taskLabel })
    .first()
    .locator("span");
  await expect(toggledTaskSpan).toHaveClass(/line-through/);
  await expect(summaryLocator).toContainText(`${initialCompleted + 1} completed`);

  // Reload page (restores active demo workspace from storage) and navigate back to Roadmap
  await page.reload();
  await expect(page.locator("text=Welcome back, Aarav")).toBeVisible({ timeout: 15_000 });
  await page.locator("aside nav button:has-text('Roadmap')").click();
  await expect(page.locator("main h2:has-text('Career Roadmap')")).toBeVisible();

  // Verify the toggled task and completed count persisted across reload
  const persistedTaskSpan = page
    .locator("main section ul li button")
    .filter({ hasText: taskLabel })
    .first()
    .locator("span");
  await expect(persistedTaskSpan).toHaveClass(/line-through/);
  await expect(page.locator("main p:has-text('milestones complete')")).toContainText(
    `${initialCompleted + 1} completed`
  );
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

test("mobile navigation across all eight modules at 390px viewport width", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator("section:has-text('Explore Demo') button:has-text('Explore Demo')").click();
  await expect(page.locator("text=Welcome back, Aarav")).toBeVisible({ timeout: 15_000 });

  const mobileModules = [
    { label: "Discover", mainHeading: "Discover" },
    { label: "Roadmap", mainHeading: "Career Roadmap" },
    { label: "Learn & Upskill", mainHeading: "Learn & Upskill" },
    { label: "Build & Showcase", mainHeading: "Build & Showcase" },
    { label: "Opportunities", mainHeading: "Opportunities" },
    { label: "Professional Identity", mainHeading: "Professional Identity" },
    { label: "Internships & Jobs", mainHeading: "Internships & Jobs" },
    { label: "AI Career Agent", mainHeading: "AI Career Agent" },
    { label: "Dashboard", mainHeading: "Welcome back, Aarav" },
  ];

  for (const mod of mobileModules) {
    // Open mobile nav drawer via hamburger menu button in top bar
    await page.locator("header button[aria-label='Open navigation menu']").click();
    const drawer = page.locator("div[role='dialog'][aria-label='Mobile navigation']");
    await expect(drawer).toBeVisible();

    // Select module inside mobile drawer
    await drawer.locator(`nav button:has-text('${mod.label}')`).click();
    await expect(drawer).toBeHidden();

    // Verify module main heading rendered and no horizontal overflow at 390px
    await expect(page.locator(`main h2:has-text('${mod.mainHeading}')`)).toBeVisible({
      timeout: 15_000,
    });
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 1
    );
    expect(hasOverflow, `Horizontal overflow detected in mobile view: ${mod.label}`).toBe(false);
  }
});
