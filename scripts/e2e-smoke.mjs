/**
 * Kokako end-to-end smoke test (desktop).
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
  const landingTitle = await page.title();
  const landingDescription = await page.locator('meta[name="description"]').getAttribute("content");
  check(
    /Kokako AI/.test(landingTitle) && /Kokako AI/.test(landingDescription ?? ""),
    `Landing is search-ready: title + description name Kokako AI (${landingTitle})`,
  );
  const structuredData = await page.evaluate(() => {
    const el = document.querySelector('script[type="application/ld+json"]');
    if (!el) return null;
    const parsed = JSON.parse(el.textContent ?? "{}");
    return (parsed["@graph"] ?? []).map((node) => node["@type"]);
  });
  check(
    Array.isArray(structuredData) &&
      structuredData.includes("SoftwareApplication") &&
      structuredData.includes("FAQPage") &&
      structuredData.includes("WebSite"),
    "Landing ships JSON-LD structured data for search engines",
  );
  const seo = await page.evaluate(async () => {
    const robotsRes = await fetch("/robots.txt");
    const sitemapRes = await fetch("/sitemap.xml");
    const ogRes = await fetch("/og.png");
    const robotsText = await robotsRes.text();
    const sitemapText = await sitemapRes.text();
    return {
      robotsStatus: robotsRes.status,
      robotsText,
      sitemapStatus: sitemapRes.status,
      sitemapHasApp: sitemapText.includes("/app"),
      ogStatus: ogRes.status,
      ogType: ogRes.headers.get("content-type"),
    };
  });
  check(
    seo.robotsStatus === 200 && /Sitemap:/i.test(seo.robotsText) && seo.sitemapStatus === 200 && !seo.sitemapHasApp,
    "robots.txt + sitemap.xml are served and keep the private workspace out of search",
  );
  check(seo.ogStatus === 200 && /image\/png/.test(seo.ogType ?? ""), "Social share image /og.png is served");
  await page.screenshot({ path: `${EVIDENCE}/landing-hero-1440.png` });
  const demoLinks = page.getByRole("link", { name: /Open in your browser/i });
  check((await demoLinks.count()) >= 2, "Landing has 'Open in your browser' demo button in hero and final CTA");
  const detected = await page.locator(".dk-detect").first().innerText();
  check(
    /^Detected: (Mac|Windows|Linux|Chromebook|iPhone|iPad|Android phone|Android tablet|your device) · (Chrome|Edge|Safari|Firefox|Samsung Internet|Opera|your browser)\./.test(detected),
    `Landing automatically detects the device and browser (${detected.split(".")[0]})`,
  );
  const downloadBtn = page.getByRole("button", { name: /^Download for / }).first();
  const downloadLabel = await downloadBtn.innerText();
  check(
    /^Download for (Mac|Windows|Linux|iPhone|iPad|Android|your device)$/.test(downloadLabel.trim()),
    `Landing device-aware download button adapts to this device ("${downloadLabel.trim()}")`,
  );
  await downloadBtn.click();
  const installDialog = page.getByRole("dialog");
  await installDialog.waitFor({ timeout: 6000 });
  check(
    /Get Kokako on /.test(await installDialog.locator("h2").innerText()) &&
      (await installDialog.innerText()).includes("Or try the demo in your browser"),
    "Download button opens device-specific install steps plus a browser fallback",
  );
  await page.screenshot({ path: `${EVIDENCE}/landing-install-1440.png` });
  await installDialog.getByRole("button", { name: "Close dialog" }).click();
  await installDialog.waitFor({ state: "detached" });
  await page.screenshot({ path: `${EVIDENCE}/landing-1440.png`, fullPage: true });

  // Chromebooks: auto-detected, with ChromeOS install steps.
  const cbCtx = await browser.newContext({
    viewport: { width: 1366, height: 850 },
    userAgent:
      "Mozilla/5.0 (X11; CrOS x86_64 14541.0.0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  });
  const cbPage = await cbCtx.newPage();
  await cbPage.goto(`${BASE}/`, { waitUntil: "networkidle" });
  const cbDetected = await cbPage.locator(".dk-detect").first().innerText();
  check(cbDetected.includes("Detected: Chromebook · Chrome."), "Landing auto-detects a Chromebook (ChromeOS)");
  const cbBtn = cbPage.getByRole("button", { name: "Install on your Chromebook" });
  check((await cbBtn.count()) === 2, "Chromebook gets its own 'Install on your Chromebook' button in hero and final CTA");
  await cbBtn.first().click();
  const cbDialog = cbPage.getByRole("dialog");
  await cbDialog.waitFor({ timeout: 6000 });
  const cbDialogText = await cbDialog.innerText();
  check(
    cbDialogText.includes("Get Kokako on your Chromebook") && /launcher and shelf/i.test(cbDialogText),
    "Chromebook install sheet explains installing from the address bar into the Launcher and shelf",
  );
  await cbPage.screenshot({ path: `${EVIDENCE}/landing-chromebook-install.png` });
  await cbCtx.close();

  await demoLinks.first().click();
  await page.waitForURL("**/app", { timeout: 20000 });
  await page.locator(".now-card").waitFor({ timeout: 15000 });
  await page.locator(".now-first-text").waitFor();
  check((await page.locator(".page-greeting").innerText()).includes("Alex"), "Demo login opens Alex's Today page");

  const firstStep = (await page.locator(".now-first-text").innerText()).trim();
  const laterSteps = await page.locator(".now-step").allInnerTexts();
  check(laterSteps.length >= 2, "Now card shows later tiny steps");
  check(laterSteps.every((step) => !step.includes(firstStep)), "First step is not duplicated in the later-steps list");

  check((await page.locator(".upnext-card .task-row").count()) >= 1, "Today shows the Up next list beside the Now card");
  await page.screenshot({ path: `${EVIDENCE}/today-1440.png`, fullPage: true });

  await page.getByRole("tab", { name: "School" }).click();
  await page.waitForFunction(
    () => {
      const img = document.querySelector(".inbox-card .brand-logo img");
      return Boolean(img && img.complete && img.naturalWidth > 0);
    },
    null,
    { timeout: 6000 },
  );
  check(
    (await page.locator(".inbox-card .brand-logo img").first().getAttribute("src")) === "/logos/gmail.svg",
    "Real Gmail logo loads in the inbox card on Today's School tab",
  );
  await page.screenshot({ path: `${EVIDENCE}/today-school-1440.png`, fullPage: true });
  await page.getByRole("tab", { name: "Now" }).click();
  await page.locator(".now-card").waitFor();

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

  /* 3B. AI Humanizer — limited free rewrites, stock-phrase cleanup, upgrade on the 4th */
  await page.locator(".side-nav").getByRole("link", { name: "Humanizer" }).click();
  await page.waitForURL("**/app/humanizer");
  await page.locator(".humanize-card").waitFor();
  check(
    (await page.locator(".usage-card-top").innerText()).includes("3 of 3 rewrites left today"),
    "Humanizer starts with 3 free rewrites today",
  );
  await page.getByRole("button", { name: /Try an example/i }).click();
  const humanizeSample = await page.locator("#humanize-input").inputValue();
  check(/delve into|fast-paced world/.test(humanizeSample), "Humanizer example loads a stiff AI-sounding draft");
  await page.getByRole("button", { name: /Humanize my writing/i }).click();
  await page.locator(".humanize-output").waitFor({ timeout: 15000 });
  const humanized = await page.locator(".humanize-output").innerText();
  check(
    humanized !== humanizeSample && !/fast-paced world|delve into|tapestry|multifaceted/i.test(humanized),
    "Humanizer removes the stiff AI stock phrases from the draft",
  );
  check(
    /Now,|Also,|On top of that|So,/.test(humanized) && /remember that|dig into/i.test(humanized),
    "Humanizer rewrites it with natural transitions and plain words",
  );
  await page.waitForFunction(
    () => document.querySelector(".usage-card-top")?.textContent?.includes("2 of 3 rewrites left today"),
    null,
    { timeout: 8000 },
  );
  check(true, "Humanizer usage counts down after a rewrite");
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${EVIDENCE}/humanizer-1440.png`, fullPage: true });

  for (let attempt = 0; attempt < 2; attempt += 1) {
    const okResponse = page.waitForResponse(
      (res) => res.url().includes("/api/humanize") && res.status() === 200,
      { timeout: 10000 },
    );
    await page.getByRole("button", { name: /Humanize my writing/i }).click();
    await okResponse;
  }
  await page.waitForFunction(
    () => document.querySelector(".usage-card-top")?.textContent?.includes("0 of 3 rewrites left today"),
    null,
    { timeout: 8000 },
  );
  check(true, "Free plan allows 3 humanizer rewrites a day");

  const humanizeLimited = page.waitForResponse(
    (res) => res.url().includes("/api/humanize") && res.status() === 402,
    { timeout: 10000 },
  );
  await page.getByRole("button", { name: /Humanize my writing/i }).click();
  await humanizeLimited;
  const humanizeUpgrade = page.getByRole("dialog");
  await humanizeUpgrade.waitFor({ timeout: 8000 });
  check(
    (await humanizeUpgrade.innerText()).includes("30 AI humanizer rewrites a day"),
    "4th humanizer rewrite of the day triggers the upgrade dialog",
  );
  await page.screenshot({ path: `${EVIDENCE}/humanizer-upgrade-1440.png` });
  await humanizeUpgrade.getByRole("button", { name: "Close dialog" }).click();
  await humanizeUpgrade.waitFor({ state: "detached" });
  await page.keyboard.press("Escape");
  await page.waitForTimeout(200);

  /* 4. Ask Kokako + free cap + demo upgrade */
  await page.locator(".side-nav").getByRole("link", { name: /Ask Kokako/ }).click();
  await page.waitForURL("**/app/ask");
  await page.locator(".ask-card").waitFor();
  await page.getByRole("button", { name: "Solve 2x + 5 = 17" }).click();
  await page.getByRole("button", { name: /Help me learn/i }).click();
  await page.locator(".answer-card .prose-kokako").waitFor({ timeout: 10000 });
  const answer = await page.locator(".answer-card").innerText();
  check(
    answer.includes("Final answer") && /x\s*=\s*6/.test(answer),
    `Step-by-step demo answer solves 2x + 5 = 17 (tail: ${answer.slice(-220).replace(/\s+/g, " ")})`,
  );
  await page.waitForFunction(
    () => document.querySelector(".usage-card")?.textContent?.includes("3 of 5"),
    null,
    { timeout: 6000 },
  );
  const usageAfterOne = await page.locator(".usage-card").innerText();
  check(usageAfterOne.includes("3 of 5"), "Free usage meter shows 3 of 5 helps left after one help");
  await page.screenshot({ path: `${EVIDENCE}/ask-answered-1440.png`, fullPage: true });

  await page.getByRole("button", { name: "Quiz me", exact: true }).click();
  await page.waitForFunction(
    () => document.querySelector(".answer-card .prose-kokako")?.textContent?.includes("Quick quiz — Linear equations"),
    { timeout: 10000 },
  );
  check(true, "Follow-up 'Quiz me' generates a quiz and uses the next help");

  await page.getByRole("button", { name: "Explain photosynthesis", exact: true }).click();
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const okResponse = page.waitForResponse(
      (res) => res.url().includes("/api/ai/ask") && res.status() === 200,
      { timeout: 10000 },
    );
    await page.getByRole("button", { name: /Help me learn/i }).click();
    await okResponse;
    await page.waitForFunction(
      () => document.querySelector(".answer-card .prose-kokako")?.textContent?.includes("Photosynthesis"),
      null,
      { timeout: 10000 },
    );
  }
  check(true, "Free plan allows 5 AI helps per day (helps 4 and 5 succeed)");

  const limitedResponse = page.waitForResponse(
    (res) => res.url().includes("/api/ai/ask") && res.status() === 402,
    { timeout: 10000 },
  );
  await page.getByRole("button", { name: /Help me learn/i }).click();
  await limitedResponse;
  const upgrade = page.getByRole("dialog");
  await upgrade.waitFor({ timeout: 8000 });
  check((await upgrade.innerText()).includes("Unlock Kokako Plus"), "6th AI help of the day triggers the upgrade dialog");
  await page.screenshot({ path: `${EVIDENCE}/upgrade-modal-1440.png` });

  await upgrade.getByRole("button", { name: /Start 7-day free trial/i }).click();
  await page.getByRole("dialog").waitFor({ state: "detached", timeout: 10000 });
  await waitText(page.locator(".toast"), "Kokako Plus is active");
  await page.waitForFunction(
    () => document.querySelector(".usage-card")?.textContent?.includes("Unlimited AI help"),
    { timeout: 8000 },
  );
  check(true, "Demo checkout activates Kokako Plus and removes the cap");

  const upgradedAsk = page.waitForResponse(
    (res) => res.url().includes("/api/ai/ask") && res.status() === 200,
    { timeout: 10000 },
  );
  await page.getByRole("button", { name: /Help me learn/i }).click();
  await upgradedAsk;
  await page.waitForFunction(
    () => document.querySelector(".answer-card .prose-kokako")?.textContent?.includes("Photosynthesis"),
    null,
    { timeout: 10000 },
  );
  check(true, "AI help succeeds after upgrading");

  // Kokako Plus raises the Humanizer allowance to 30 a day.
  await page.locator(".side-nav").getByRole("link", { name: "Humanizer" }).click();
  await page.waitForURL("**/app/humanizer");
  await page.locator(".humanize-card").waitFor();
  check(
    (await page.locator(".usage-card-top").innerText()).includes("27 of 30 rewrites left today"),
    "Kokako Plus raises the humanizer allowance to 30 a day",
  );
  await page.getByRole("button", { name: /Try an example/i }).click();
  const plusHumanize = page.waitForResponse(
    (res) => res.url().includes("/api/humanize") && res.status() === 200,
    { timeout: 10000 },
  );
  await page.getByRole("button", { name: /Humanize my writing/i }).click();
  await plusHumanize;
  await page.locator(".humanize-output").waitFor({ timeout: 10000 });
  await page.waitForFunction(
    () => document.querySelector(".usage-card-top")?.textContent?.includes("26 of 30 rewrites left today"),
    null,
    { timeout: 8000 },
  );
  check(true, "Humanizer works after upgrading and counts down from 30");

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
  const animalButton = page.getByRole("button", { name: /Add task: Science test on animals/i });
  check((await animalButton.count()) === 1, "New actionable Gmail item is available to add");
  await animalButton.click();
  await waitText(page.locator(".toast"), "Added to your plan");
  const persisted = await page.evaluate(async () => (await fetch("/api/tasks")).json());
  check(
    persisted.tasks.some((task) => task.title === "Science test on animals"),
    "Gmail-derived task persists via the API",
  );
  await page.getByRole("button", { name: /Refresh demo/i }).click();
  await waitText(page.locator(".toast"), "Demo data refreshed");
  check(true, "Connectors refresh works");
  await page.screenshot({ path: `${EVIDENCE}/connectors-1440.png`, fullPage: true });

  // Google setup guide opens instead of a dead-end toast.
  check(
    (await page.locator(".connector-tabs [role='tab']").allInnerTexts()).map((t) => t.replace(/[0-9]/g, "").trim()).join("|") ===
      "Gmail|Calendar|Docs|Classroom",
    "Connectors are organised into Gmail · Calendar · Docs · Classroom tabs",
  );
  await page.getByRole("button", { name: /Connect Google Workspace/i }).click();
  const googleDialog = page.getByRole("dialog");
  await googleDialog.waitFor({ timeout: 6000 });
  check(
    (await googleDialog.innerText()).includes("Connect Google in about 5 minutes") &&
      (await googleDialog.locator(".setup-copy-row code").innerText()).endsWith("/api/auth/google/callback"),
    "Google setup guide shows clickable steps and the exact redirect address",
  );
  await googleDialog.getByRole("button", { name: "Close dialog" }).click();
  await googleDialog.waitFor({ state: "detached" });

  /* 6B. Suggestions */
  await page.locator(".side-nav").getByRole("link", { name: /Suggestions/ }).click();
  await page.waitForURL("**/app/suggestions");
  await page.locator(".suggestion-card").first().waitFor({ timeout: 15000 });
  const animalCard = page.locator(".suggestion-card").filter({ hasText: "Science test on animals" }).first();
  check(
    (await animalCard.locator("h3").innerText()).includes("Kokako assumes you have an upcoming Science test on animals"),
    "Suggestions infers the upcoming Science test on animals",
  );
  check((await animalCard.locator(".evidence-row").count()) >= 5, "Suggestion cites 5+ clues across Gmail, Calendar, Docs and Classroom");
  await page.waitForFunction(
    () => {
      const img = document.querySelector(".suggestion-card .evidence-row .brand-logo img");
      return Boolean(img && img.complete && img.naturalWidth > 0);
    },
    null,
    { timeout: 6000 },
  );
  check(true, "Real app logos render on suggestion evidence");
  await page.screenshot({ path: `${EVIDENCE}/suggestions-1440.png`, fullPage: true });

  await animalCard.getByRole("button", { name: /Add 3 prep tasks/i }).click();
  await waitText(page.locator(".toast"), "prep tasks added");
  const afterPlan = await page.evaluate(async () => (await fetch("/api/tasks")).json());
  check(
    afterPlan.tasks.some((task) => task.title.toLowerCase().includes("animals cheat sheet")),
    "Suggestion prep tasks save to the planner",
  );
  check(await animalCard.getByRole("button", { name: /Prep tasks added/i }).isVisible(), "Prep task button confirms success");

  await page.getByRole("button", { name: /Kokako missed a test/i }).click();
  const reportDialog = page.getByRole("dialog");
  await reportDialog.waitFor();
  await reportDialog.getByLabel("School").fill("Northgate High");
  await reportDialog.getByLabel("Grade").selectOption("Grade 10");
  await reportDialog.getByLabel("Subject").selectOption("Science");
  await reportDialog.getByLabel("What is the test on?").fill("photosynthesis");
  await reportDialog.getByLabel(/What did your teacher say/).fill("Chapter 6: light reactions and the Calvin cycle");
  await reportDialog.locator(".modal-actions").getByRole("button", { name: /Add to Suggestions/i }).click();
  await reportDialog.waitFor({ state: "detached", timeout: 8000 });
  const reportedCard = page.locator(".suggestion-card").filter({ hasText: "photosynthesis" }).first();
  await reportedCard.waitFor({ timeout: 8000 });
  const reportedText = await reportedCard.innerText();
  check(
    reportedText.includes("Reported by you") &&
      reportedText.includes("Grade 10") &&
      /what the test likely looks like/i.test(reportedText),
    "Missed-test report creates a Suggestion tailored to grade + school with a likely test shape",
  );
  await reportedCard.getByRole("button", { name: /Remove my report/i }).click();
  await reportedCard.waitFor({ state: "detached", timeout: 8000 });
  check(true, "Removing a reported test removes its Suggestion");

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
  const search = page.getByPlaceholder("Search your library…");
  await search.fill("photosynthesis");
  await page.waitForTimeout(200);
  check((await page.locator(".library-list .library-card").count()) >= 1, "Library search filters to saved helps");
  await search.fill("zzzznotfound");
  await page.waitForTimeout(200);
  check((await page.locator(".library-list .library-card").count()) === 0, "Library search shows an empty state for no matches");
  await search.fill("");
  await page.locator(".library-card-head").first().click();
  await page.screenshot({ path: `${EVIDENCE}/library-1440.png`, fullPage: true });
  await page.getByRole("tab", { name: /Class docs/ }).click();
  await page.locator(".doc-library-list .library-card").first().waitFor();
  check(true, "Library tabs switch between saved helps and class docs");
  await page.screenshot({ path: `${EVIDENCE}/library-docs-1440.png`, fullPage: true });

  /* 9. Settings — tabbed: You · Look · Plan · AI · Data */
  await page.goto(`${BASE}/app/settings`, { waitUntil: "networkidle" });
  await page.locator("#settings-profile").waitFor();
  check(
    (await page.getByRole("tab").allInnerTexts()).map((t) => t.trim()).join("|") === "You|Look|Plan|AI|Data",
    "Settings is split into five short tabs",
  );
  await page.getByRole("tab", { name: "You" }).focus();
  await page.keyboard.press("ArrowRight");
  check(
    (await page.getByRole("tab", { name: "Look" }).getAttribute("aria-selected")) === "true",
    "Settings tabs support arrow-key navigation",
  );
  await page.getByRole("tab", { name: "You" }).click();
  await page.getByRole("tab", { name: "Plan" }).click();
  await page.locator(".plan-card-settings").waitFor();
  check((await page.locator(".plan-card-settings").innerText()).includes("Kokako Plus"), "Settings reflects the active Plus plan");
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${EVIDENCE}/settings-plan-1440.png`, fullPage: true });
  await page.getByRole("tab", { name: "You" }).click();
  await page.locator("#settings-profile").waitFor();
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
  // Colour themes apply instantly and persist.
  await page.getByRole("tab", { name: "Look" }).click();
  await page.getByRole("button", { name: /Ocean/ }).click();
  check(
    (await page.evaluate(() => document.documentElement.getAttribute("data-theme"))) === "ocean",
    "Settings → Look changes the accent colour instantly",
  );
  check(
    (await page.locator(".theme-grid button[aria-pressed='true']").innerText()).includes("Ocean"),
    "Selected colour theme is announced with aria-pressed",
  );
  await page.waitForTimeout(350);
  await page.screenshot({ path: `${EVIDENCE}/settings-look-1440.png`, fullPage: true });
  await page.reload({ waitUntil: "networkidle" });
  await page.locator("#settings-profile").waitFor();
  check(
    (await page.evaluate(() => document.documentElement.getAttribute("data-theme"))) === "ocean",
    "Chosen colour theme persists after a reload",
  );
  await page.getByRole("tab", { name: "Look" }).click();
  await page.getByRole("button", { name: /Lime/ }).click();
  check(
    (await page.evaluate(() => document.documentElement.getAttribute("data-theme"))) === null,
    "Colour theme can be switched back to the default Lime",
  );

  await page.getByRole("tab", { name: "AI" }).click();
  const connectAiButton = page.getByRole("button", { name: /Connect AI with NVIDIA/i });
  check((await connectAiButton.count()) === 1, "Settings offers in-app NVIDIA AI setup when AI isn't connected");
  await connectAiButton.click();
  const aiDialog = page.getByRole("dialog");
  await aiDialog.waitFor();
  const aiDialogText = await aiDialog.innerText();
  check(
    aiDialogText.includes("Connect AI in 2 minutes") && aiDialogText.includes("Open Nemotron 3 Ultra on NVIDIA"),
    "AI setup guide explains NVIDIA NIM with clickable step-by-step instructions",
  );
  await page.screenshot({ path: `${EVIDENCE}/ai-setup-1440.png` });
  await aiDialog.getByRole("button", { name: "Close dialog" }).click();
  await aiDialog.waitFor({ state: "detached" });
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${EVIDENCE}/settings-1440.png`, fullPage: true });

  // Setup endpoints validate obvious mistakes without sending users to external sites.
  const aiValidationRes = await context.request.post(`${BASE}/api/setup/ai`, {
    data: { apiKey: "not-an-nvidia-key" },
  });
  const aiValidation = { status: aiValidationRes.status(), body: await aiValidationRes.json() };
  check(aiValidation.status === 400, "AI setup rejects a key that doesn't start with nvapi- with a clear error");
  const googleSaveRes = await context.request.post(`${BASE}/api/setup/google`, {
    data: { clientId: "123-test.apps.googleusercontent.com", clientSecret: "GOCSPX-test-secret" },
  });
  const googleSave = { status: googleSaveRes.status(), body: await googleSaveRes.json() };
  check(
    googleSave.status === 200 && googleSave.body.config?.googleConfigured === true,
    "Google credentials can be saved from inside the app without editing files",
  );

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
