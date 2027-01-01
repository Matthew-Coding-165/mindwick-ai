/**
 * Cue end-to-end smoke test (desktop).
 * Requires: production server running at http://localhost:3000 and a clean demo store.
 * Run: node scripts/e2e-smoke.mjs
 */
import assert from "node:assert/strict";
import { chromium } from "playwright-core";

const BASE = process.env.BASE_URL || "http://localhost:3000";
const CHROME =
  process.env.CHROME_PATH || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const EVIDENCE = "reports/design-evidence";

function check(condition, message) {
  assert.ok(condition, `CHECK FAILED: ${message}`);
  console.log(`✓ ${message}`);
}

async function waitText(locator, text, timeout = 8000) {
  await locator.filter({ hasText: text }).first().waitFor({ state: "visible", timeout });
}

const browser = await chromium.launch({
  executablePath: CHROME,
  headless: true,
  args: ["--no-sandbox"],
});
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
const page = await context.newPage();
const pageErrors = [];
const consoleErrors = [];
page.on("pageerror", (error) => pageErrors.push(error.message));
page.on("console", (message) => {
  if (message.type() === "error") consoleErrors.push(message.text());
});

try {
  /* 1. Landing → demo login → Today */
  await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
  await page.getByRole("link", { name: /Try the live demo/i }).first().click();
  await page.waitForURL("**/app", { timeout: 20000 });
  await page.locator(".now-card").waitFor({ timeout: 15000 });
  await page.locator(".now-first-text").waitFor();
  check((await page.locator(".page-greeting").innerText()).includes("Alex"), "Demo login opens Alex's Today page");

  const firstStep = (await page.locator(".now-first-text").innerText()).trim();
  const laterSteps = await page.locator(".now-step").allInnerTexts();
  check(laterSteps.length >= 2, "Now card shows later tiny steps");
  check(laterSteps.every((step) => !step.includes(firstStep)), "First step is not duplicated in the later-steps list");

  await page.screenshot({ path: `${EVIDENCE}/today-1440.png`, fullPage: true });

  /* 2. Quick capture */
  await page.getByRole("button", { name: "Capture a new task" }).click();
  const capture = page.getByRole("dialog");
  await capture.waitFor();
  await page.screenshot({ path: `${EVIDENCE}/capture-modal-1440.png` });
  await capture.getByLabel("What's due?").fill("Chapter 8 problems 1–12");
  await capture.getByRole("button", { name: "Science", exact: true }).click();
  await capture.locator(".capture-form").getByRole("button", { name: "15", exact: true }).click();
  await capture.getByRole("button", { name: "Add to my plan" }).click();
  await page.getByRole("dialog").waitFor({ state: "detached", timeout: 8000 });
  await waitText(page.locator(".task-row"), "Chapter 8 problems 1–12");
  check(true, "Quick Capture creates a task and it appears in Today's plan");

  /* 3. Done → Handed in */
  const row = page.locator(".task-row").filter({ hasText: "Chapter 8 problems 1–12" });
  await row.locator(".task-check").click();
  await row.getByRole("button", { name: "Hand in" }).waitFor();
  await row.getByRole("button", { name: "Hand in" }).click();
  await row.locator(".status-chip--green").waitFor();
  check((await row.innerText()).includes("Handed in"), "A task moves through Done → Handed in");

  /* 4. Ask Cue + free cap + demo upgrade */
  await page.locator(".side-nav").getByRole("link", { name: /Ask Cue/ }).click();
  await page.waitForURL("**/app/ask");
  await page.locator(".ask-card").waitFor();
  await page.getByRole("button", { name: "Solve 2x + 5 = 17" }).click();
  await page.getByRole("button", { name: /Help me learn/i }).click();
  await page.locator(".answer-card .prose-cue").waitFor({ timeout: 10000 });
  const answer = await page.locator(".answer-card").innerText();
  check(
    answer.includes("Final answer") && /x\s*=\s*6/.test(answer),
    `Step-by-step demo answer solves 2x + 5 = 17 (tail: ${answer.slice(-220).replace(/\s+/g, " ")})`,
  );
  const usageAfterOne = await page.locator(".usage-card").innerText();
  check(usageAfterOne.includes("1 of 3"), "Free usage meter updates after one help");
  await page.screenshot({ path: `${EVIDENCE}/ask-answered-1440.png`, fullPage: true });

  await page.getByRole("button", { name: "Quiz me", exact: true }).click();
  await page.waitForFunction(
    () => document.querySelector(".answer-card .prose-cue")?.textContent?.includes("Quick quiz — Linear equations"),
    { timeout: 10000 },
  );
  check(true, "Follow-up 'Quiz me' generates a quiz and uses the next help");

  await page.getByRole("button", { name: "Explain photosynthesis", exact: true }).click();
  await page.getByRole("button", { name: /Help me learn/i }).click();
  const upgrade = page.getByRole("dialog");
  await upgrade.waitFor({ timeout: 8000 });
  check((await upgrade.innerText()).includes("Unlock Cue Plus"), "Fourth free AI help triggers the upgrade dialog");
  await page.screenshot({ path: `${EVIDENCE}/upgrade-modal-1440.png` });

  await upgrade.getByRole("button", { name: /Start 7-day free trial/i }).click();
  await page.getByRole("dialog").waitFor({ state: "detached", timeout: 10000 });
  await waitText(page.locator(".toast"), "Cue Plus is active");
  await page.waitForFunction(
    () => document.querySelector(".usage-card")?.textContent?.includes("Unlimited AI help"),
    { timeout: 8000 },
  );
  check(true, "Demo checkout activates Cue Plus and removes the cap");

  await page.getByRole("button", { name: /Help me learn/i }).click();
  await page.waitForFunction(
    () => document.querySelector(".answer-card .prose-cue")?.textContent?.includes("Photosynthesis"),
    { timeout: 10000 },
  );
  check(true, "AI help succeeds after upgrading");

  /* 5. Focus timer */
  await page.goto(`${BASE}/app/focus`, { waitUntil: "networkidle" });
  await page.locator(".focus-card").waitFor();
  const before = await page.locator(".timer-value").innerText();
  await page.getByRole("button", { name: /^Start$/ }).click();
  await page.waitForTimeout(1350);
  const running = await page.locator(".timer-value").innerText();
  check(running !== before, "Focus timer counts down when started");
  await page.getByRole("button", { name: /Pause/ }).click();
  const paused = await page.locator(".timer-value").innerText();
  await page.waitForTimeout(1250);
  check((await page.locator(".timer-value").innerText()) === paused, "Focus timer pauses");
  await page.getByRole("button", { name: /Reset/i }).click();
  await page.screenshot({ path: `${EVIDENCE}/focus-1440.png`, fullPage: true });

  // Fast-forward a 2-minute session to test logging.
  const clockPage = await context.newPage();
  await clockPage.clock.install();
  await clockPage.goto(`${BASE}/app/focus`, { waitUntil: "domcontentloaded" });
  await clockPage.locator(".focus-card").waitFor({ timeout: 15000 });
  await clockPage.getByRole("button", { name: "2 min", exact: true }).click();
  await clockPage.getByRole("button", { name: /^Start$/ }).click();
  await clockPage.clock.runFor(125000);
  await clockPage.locator(".focus-finished").waitFor({ timeout: 10000 });
  check(
    (await clockPage.locator(".focus-log").innerText()).includes("2 min"),
    "Completed focus session logs and shows the banked banner + log entry",
  );
  await clockPage.close();

  /* 6. Connectors */
  await page.goto(`${BASE}/app/connectors`, { waitUntil: "networkidle" });
  await page.locator("#conn-gmail").waitFor();
  const vocabButton = page.getByRole("button", { name: /Add task: Chapter 8 Spanish vocab review/i });
  check((await vocabButton.count()) === 1, "New actionable Gmail item is available to add");
  await vocabButton.click();
  await waitText(page.locator(".toast"), "Added to your plan");
  const persisted = await page.evaluate(async () => (await fetch("/api/tasks")).json());
  check(
    persisted.tasks.some((task) => task.title === "Chapter 8 Spanish vocab review"),
    "Gmail-derived task persists via the API",
  );
  await page.getByRole("button", { name: /Refresh demo/i }).click();
  await waitText(page.locator(".toast"), "Demo data refreshed");
  check(true, "Connectors refresh works");
  await page.screenshot({ path: `${EVIDENCE}/connectors-1440.png`, fullPage: true });

  /* 7. Planner */
  await page.goto(`${BASE}/app/planner`, { waitUntil: "networkidle" });
  await page.locator(".week-scroller").waitFor();
  check((await page.locator(".week-scroller .day-col").count()) === 7, "Planner renders seven day columns");
  check(
    (await page.locator(".week-scroller").innerText()).includes("Chapter 8 problems 1–12"),
    "Captured task shows up in the planner week",
  );
  await page.screenshot({ path: `${EVIDENCE}/planner-1440.png`, fullPage: true });

  /* 8. Library */
  await page.goto(`${BASE}/app/library`, { waitUntil: "networkidle" });
  await page.locator(".library-card").first().waitFor();
  await page.locator(".library-card-head").first().click();
  await page.locator(".library-card-body").first().waitFor();
  check(true, "Saved AI help expands in the Library");
  const search = page.getByPlaceholder("Search helps and docs…");
  await search.fill("photosynthesis");
  await page.waitForTimeout(200);
  check((await page.locator(".library-list .library-card").count()) >= 1, "Library search filters to saved helps");
  await search.fill("zzzznotfound");
  await page.waitForTimeout(200);
  check((await page.locator(".library-list .library-card").count()) === 0, "Library search shows an empty state for no matches");
  await search.fill("");
  await page.locator(".library-card-head").first().click();
  await page.screenshot({ path: `${EVIDENCE}/library-1440.png`, fullPage: true });

  /* 9. Settings */
  await page.goto(`${BASE}/app/settings`, { waitUntil: "networkidle" });
  await page.locator(".plan-card-settings").waitFor();
  check((await page.locator(".plan-card-settings").innerText()).includes("Cue Plus"), "Settings reflects the active Plus plan");
  await page.selectOption("#settings-grade", "Grade 10");
  check((await page.locator(".mode-preview").innerText()).includes("Solo mode"), "Grade change previews Solo mode");
  await page.getByRole("button", { name: "Save changes" }).click();
  await waitText(page.locator(".toast"), "Profile updated");
  await page.waitForFunction(
    () => document.querySelector(".side-user-text")?.textContent?.includes("Grade 10 · Solo"),
    { timeout: 8000 },
  );
  check(true, "Profile save updates grade and study mode");
  await page.selectOption("#settings-grade", "Grade 9");
  await page.getByRole("button", { name: "Save changes" }).click();
  await waitText(page.locator(".toast"), "Profile updated");
  await page.waitForFunction(
    () => document.querySelector(".side-user-text")?.textContent?.includes("Grade 9 · Co-pilot"),
    { timeout: 8000 },
  );
  await page.screenshot({ path: `${EVIDENCE}/settings-1440.png`, fullPage: true });

  /* 10. Auth guard + logout */
  const anon = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const anonPage = await anon.newPage();
  await anonPage.goto(`${BASE}/app`, { waitUntil: "domcontentloaded" });
  check(anonPage.url().includes("/login"), "Unauthenticated /app redirects to /login");
  await anon.close();

  const relevantConsoleErrors = consoleErrors.filter(
    (text) => !/Failed to load resource.*(402|401)/i.test(text),
  );
  check(pageErrors.length === 0, `No uncaught page errors (${pageErrors.join("; ")})`);
  check(
    relevantConsoleErrors.length === 0,
    `No unexpected console errors (${relevantConsoleErrors.join("; ")})`,
  );

  console.log("\nAll desktop E2E checks passed.");
} catch (error) {
  await page.screenshot({ path: `${EVIDENCE}/e2e-failure.png`, fullPage: true }).catch(() => {});
  console.error("\nE2E FAILURE:", error.message);
  if (consoleErrors.length) console.error("Console errors:", consoleErrors);
  if (pageErrors.length) console.error("Page errors:", pageErrors);
  process.exitCode = 1;
} finally {
  await browser.close();
}
