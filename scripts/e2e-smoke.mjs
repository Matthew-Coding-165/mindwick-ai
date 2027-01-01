/**
 * MindWick end-to-end smoke test (desktop).
 * Requires: production server running at http://localhost:3000 and a clean demo store.
 * Run: node scripts/e2e-smoke.mjs
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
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

const STORE_PATH = path.resolve(process.cwd(), "data", "store.json");
function readStoreFile() {
  try {
    return JSON.parse(fs.readFileSync(STORE_PATH, "utf8"));
  } catch {
    return {
      users: [],
      sessions: {},
      tasks: [],
      focusSessions: [],
      studySessions: [],
      reportedTests: [],
      connectorCache: {},
      settings: {},
    };
  }
}
function writeStoreFile(store) {
  fs.mkdirSync(path.dirname(STORE_PATH), { recursive: true });
  fs.writeFileSync(STORE_PATH, JSON.stringify(store, null, 2));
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
    /MindWick AI/.test(landingTitle) && /MindWick AI/.test(landingDescription ?? ""),
    `Landing is search-ready: title + description name MindWick AI (${landingTitle})`,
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
  const openLinks = page.getByRole("link", { name: /Open in your browser/i });
  check((await openLinks.count()) >= 2, "Landing has 'Open in your browser' button in hero and final CTA");
  check((await openLinks.first().getAttribute("href")) === "/login", "Landing 'Open in your browser' goes to the sign-in page, not straight to fake data");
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
    /Get MindWick on /.test(await installDialog.locator("h2").innerText()) &&
      (await installDialog.innerText()).includes("Or open MindWick in your browser") &&
      (await installDialog.getByRole("link", { name: /Or open MindWick in your browser/i }).getAttribute("href")) === "/login",
    "Download button opens device-specific install steps plus a sign-in browser fallback",
  );
  await page.screenshot({ path: `${EVIDENCE}/landing-install-1440.png` });
  await installDialog.getByRole("button", { name: "Close dialog" }).click();
  await installDialog.waitFor({ state: "detached" });
  await page.screenshot({ path: `${EVIDENCE}/landing-1440.png`, fullPage: true });

  // When the browser supports the native install prompt, Download triggers one tap instead of a guide.
  await page.evaluate(() => {
    const event = new Event("beforeinstallprompt");
    event.prompt = async () => {
      window.__mwPromptCalled = true;
    };
    event.userChoice = Promise.resolve({ outcome: "accepted" });
    window.dispatchEvent(event);
  });
  await page.waitForFunction(() => document.querySelector(".dk-detect")?.textContent?.includes("one tap"));
  await downloadBtn.click();
  await page.waitForFunction(() => window.__mwPromptCalled === true);
  check(
    (await page.getByRole("dialog").count()) === 0,
    "One-tap install triggers the browser's native install prompt instead of opening a long guide",
  );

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
    cbDialogText.includes("Get MindWick on your Chromebook") && /launcher and shelf/i.test(cbDialogText),
    "Chromebook install sheet explains installing from the address bar into the Launcher and shelf",
  );
  await cbPage.screenshot({ path: `${EVIDENCE}/landing-chromebook-install.png` });
  await cbCtx.close();

  /* 1A. Connection-first gate: real accounts must connect BOTH Google and NVIDIA first */
  const seeded = readStoreFile();
  const seededAt = new Date().toISOString();
  seeded.users.push(
    {
      id: "u_gate_1",
      name: "Gate Tester",
      email: "gate1@example.com",
      grade: "Grade 9",
      mode: "copilot",
      plan: "free",
      aiUsesDate: "2026-01-01",
      aiUsesCount: 0,
      isDemo: false,
      createdAt: seededAt,
    },
    {
      id: "u_gate_2",
      name: "Google Tester",
      email: "gate2@example.com",
      grade: "Grade 9",
      mode: "copilot",
      plan: "free",
      aiUsesDate: "2026-01-01",
      aiUsesCount: 0,
      isDemo: false,
      createdAt: seededAt,
      google: {
        email: "gate2@example.com",
        name: "Google Tester",
        tokens: { accessToken: "seed", expiresAt: Date.now() + 3600000, scope: "openid email" },
      },
    },
  );
  seeded.sessions.s_gate_1 = "u_gate_1";
  seeded.sessions.s_gate_2 = "u_gate_2";
  writeStoreFile(seeded);

  const gateCtx = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    permissions: ["clipboard-read", "clipboard-write"],
  });
  await gateCtx.addCookies([{ name: "mindwick_session", value: "s_gate_1", url: BASE }]);
  const gatePage = await gateCtx.newPage();
  await gatePage.goto(`${BASE}/app`, { waitUntil: "networkidle" });
  await gatePage.locator(".gate-card").waitFor({ timeout: 10000 });
  const gateText = await gatePage.locator(".gate-card").innerText();
  check(
    /Connect two things/.test(gateText) && gateText.includes("School stuff") && gateText.includes("AI brain"),
    "Signed-in account without connections sees only the two-step connect gate",
  );
  check(
    (await gatePage.locator(".now-card").count()) === 0 &&
      (await gatePage.locator(".gate-steps > section").count()) === 2 &&
      (await gatePage.locator(".gate-next-tag").innerText()).trim() === "Do this next" &&
      gateText.includes("0 of 2 connected.") &&
      gateText.includes("Stuck connecting?"),
    "Nothing from the workspace is shown before connecting; the gate shows progress, next step and help",
  );
  await gatePage.screenshot({ path: `${EVIDENCE}/gate-1440.png` });

  await gatePage.getByRole("button", { name: /Set up Google/i }).click();
  const googleGuide = gatePage.getByRole("dialog");
  await googleGuide.waitFor();
  check(
    (await googleGuide.innerText()).includes("Step 1 of 6") &&
      (await googleGuide.innerText()).includes("Make a free Google project") &&
      /phone or iPad/i.test(await googleGuide.innerText()),
    "Google setup opens a one-thing-at-a-time 6-step wizard with phone/iPad guidance",
  );
  await googleGuide.getByRole("button", { name: "Next", exact: true }).click();
  check(
    (await googleGuide.innerText()).includes("Step 2 of 6") &&
      (await googleGuide.locator(".setup-api-link").count()) === 4,
    "Google wizard step 2 links the 4 APIs to enable",
  );

  // A phone reloading mid-setup should resume at the same step (progress is in sessionStorage).
  await gatePage.reload({ waitUntil: "networkidle" });
  await gatePage.locator(".gate-card").waitFor({ timeout: 10000 });
  await gatePage.getByRole("button", { name: /Set up Google/i }).click();
  const resumedGuide = gatePage.getByRole("dialog");
  await resumedGuide.waitFor();
  await resumedGuide.getByText("Step 2 of 6").waitFor({ timeout: 5000 });
  check(
    (await resumedGuide.innerText()).includes("Turn on 4 school tools"),
    "Google wizard resumes at the saved step after a phone-style page reload",
  );
  const googleGuideRef = resumedGuide;
  await googleGuideRef.getByRole("button", { name: "Next", exact: true }).click();
  check((await googleGuideRef.innerText()).includes("Tell Google who MindWick is"), "Google wizard step 3 covers the consent screen");
  await googleGuideRef.getByRole("button", { name: "Next", exact: true }).click();
  const testUserStep = await googleGuideRef.innerText();
  check(
    testUserStep.includes("Add your email as a test user") && /once a week/i.test(testUserStep),
    "Google wizard step 4 adds the user as a test user and explains the 7-day reconnect",
  );
  await googleGuideRef.getByRole("button", { name: "Next", exact: true }).click();
  const scopeStep = await googleGuideRef.innerText();
  check(
    scopeStep.includes("Tick the 5 things MindWick may read") &&
      (await googleGuideRef.locator(".setup-scope-row").count()) === 5 &&
      scopeStep.includes("gmail.readonly") &&
      scopeStep.includes("classroom.coursework.me.readonly") &&
      scopeStep.includes("Manually add scopes"),
    "Google wizard step 5 includes the Data Access read-only scopes that were previously missing",
  );
  await gatePage.screenshot({ path: `${EVIDENCE}/google-guide-step5-1440.png` });
  await googleGuideRef.getByRole("button", { name: "Next", exact: true }).click();
  check(
    (await googleGuideRef.innerText()).includes("Make a sign-in key") &&
      (await googleGuideRef.locator(".setup-copy-row code").innerText()).endsWith("/api/auth/google/callback") &&
      (await googleGuideRef.locator("#google-client-id").count()) === 1 &&
      (await googleGuideRef.locator("#google-client-secret").count()) === 1,
    "Google wizard step 6 copies the exact redirect URI and collects Client ID + secret",
  );
  await gatePage.evaluate(() => navigator.clipboard.writeText("12345-paste.apps.googleusercontent.com"));
  await googleGuideRef.getByRole("button", { name: "Paste Client ID" }).click();
  await gatePage.waitForFunction(
    () => document.querySelector("#google-client-id")?.value === "12345-paste.apps.googleusercontent.com",
    null,
    { timeout: 5000 },
  );
  check(true, "Google wizard Paste button fills Client ID from the clipboard");
  await gatePage.screenshot({ path: `${EVIDENCE}/google-guide-step6-1440.png` });
  await googleGuideRef.getByRole("button", { name: /Back/ }).click();
  check((await googleGuideRef.innerText()).includes("Step 5 of 6"), "Google wizard Back returns to the previous step");
  await googleGuideRef.getByRole("button", { name: "Close dialog" }).click();
  await googleGuideRef.waitFor({ state: "detached" });
  await gatePage.evaluate(() => sessionStorage.removeItem("mindwick_google_setup_v1"));

  await gatePage.getByRole("button", { name: /Connect AI brain/i }).click();
  const aiGuide = gatePage.getByRole("dialog");
  await aiGuide.waitFor();
  const aiGuideText = await aiGuide.innerText();
  check(
    aiGuideText.includes("Connect AI in 3 tiny steps") &&
      aiGuideText.includes("Open NVIDIA API keys") &&
      (await aiGuide.getByRole("link", { name: /Open NVIDIA API keys/i }).getAttribute("href")) ===
        "https://build.nvidia.com/settings/api-keys" &&
      /Generate API Key/i.test(aiGuideText),
    "AI setup opens a 3-step NVIDIA guide with the real key page",
  );
  check(
    /trial/i.test(aiGuideText) && /saves prompts/i.test(aiGuideText) && /40 questions a minute/i.test(aiGuideText),
    "AI setup states NVIDIA's trial limits and prompt logging in plain words",
  );
  await gatePage.evaluate(() => navigator.clipboard.writeText("nvapi-paste-test"));
  await aiGuide.getByRole("button", { name: "Paste", exact: true }).click();
  await gatePage.waitForFunction(
    () => document.querySelector("#nvidia-api-key")?.value === "nvapi-paste-test",
    null,
    { timeout: 5000 },
  );
  check(true, "AI setup Paste button fills the key field from the clipboard");
  await gatePage.screenshot({ path: `${EVIDENCE}/ai-guide-step1-1440.png` });
  await aiGuide.getByRole("button", { name: "Close dialog" }).click();
  await aiGuide.waitFor({ state: "detached" });
  await gateCtx.close();

  const gateCtx2 = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  await gateCtx2.addCookies([{ name: "mindwick_session", value: "s_gate_2", url: BASE }]);
  const gatePage2 = await gateCtx2.newPage();
  await gatePage2.goto(`${BASE}/app`, { waitUntil: "networkidle" });
  await gatePage2.locator(".gate-steps > section.is-done").first().waitFor({ timeout: 10000 });
  check(
    (await gatePage2.locator(".gate-steps > section.is-done").count()) === 1 &&
      (await gatePage2.locator(".gate-next-tag").innerText()).trim() === "Do this next" &&
      (await gatePage2.locator(".gate-card").innerText()).includes("Connected as gate2@example.com") &&
      (await gatePage2.locator(".gate-card").innerText()).includes("1 of 2 connected."),
    "With Google connected, the gate confirms it, shows 1 of 2 and points at the AI step",
  );
  await gatePage2.screenshot({ path: `${EVIDENCE}/gate-google-done-1440.png` });
  await gatePage2.getByRole("button", { name: /Connect AI brain/i }).click();
  const gateAiDialog = gatePage2.getByRole("dialog");
  await gateAiDialog.waitFor();
  check((await gateAiDialog.innerText()).includes("Connect AI in 3 tiny steps"), "The remaining gate step opens the NVIDIA guide");
  await gateAiDialog.getByRole("button", { name: "Close dialog" }).click();
  await gateCtx2.close();

  /* 1B. Landing sign-in → explicit sample preview → Today */
  await openLinks.first().click();
  await page.waitForURL("**/login", { timeout: 20000 });
  check(
    (await page.getByRole("heading", { name: "Connect your school tools." }).isVisible()) &&
      /Preview the sample workspace \(not connected\)/.test(await page.locator(".auth-card").innerText()),
    "Sign-in page asks to connect school tools and offers the clearly labelled sample preview",
  );
  await page.screenshot({ path: `${EVIDENCE}/login-1440.png`, fullPage: true });
  await page.getByRole("link", { name: /Preview the sample workspace/ }).click();
  await page.waitForURL("**/app", { timeout: 20000 });
  await page.locator(".preview-banner").waitFor({ timeout: 15000 });
  const bannerText = await page.locator(".preview-banner").innerText();
  check(
    bannerText.includes("Sample preview") && /not connected/i.test(bannerText),
    "Sample preview carries a persistent 'Sample preview — not connected' banner",
  );
  await page.locator(".now-card").waitFor({ timeout: 15000 });
  await page.locator(".now-first-text").waitFor();
  check(
    (await page.locator(".page-greeting").innerText()).includes("Sample preview.") &&
      (await page.locator(".side-user-text").innerText()).includes("Sample Student") &&
      (await page.locator(".side-nav .side-link").count()) === 6,
    "Sample preview is labelled Sample Student and the sidebar is simplified to 6 core tabs",
  );
  const installPill = page.locator(".install-pill").first();
  check(await installPill.isVisible(), "Workspace top bar has an Install app button on every page");
  await installPill.click();
  const appInstallDialog = page.getByRole("dialog");
  await appInstallDialog.waitFor({ timeout: 6000 });
  check(
    (await appInstallDialog.innerText()).includes("Get MindWick on your") &&
      (await appInstallDialog.innerText()).includes("Or open MindWick in your browser") &&
      (await appInstallDialog.locator(".install-modal-steps li").count()) === 3,
    "App Install button opens the simple 3-step install sheet",
  );
  await page.screenshot({ path: `${EVIDENCE}/install-modal-app-1440.png` });
  await appInstallDialog.getByRole("button", { name: "Close dialog" }).click();
  await appInstallDialog.waitFor({ state: "detached" });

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

  /* 1C. Dedicated Homework tab — unlimited, with Humanizer + writing voice */
  await page.locator(".side-nav").getByRole("link", { name: "Homework" }).click();
  await page.waitForURL("**/app/homework");
  await page.locator(".homework-card").waitFor({ timeout: 10000 });
  check(
    (await page.locator(".page-head").innerText()).includes("Homework, handled.") &&
      (await page.locator(".page-head").innerText()).includes("Unlimited homework help"),
    "Dedicated Homework tab is in the nav and clearly labelled unlimited",
  );
  await page.locator(".sample-chip").filter({ hasText: "Solve 2x + 5 = 17" }).click();
  await page.getByRole("button", { name: /Help me learn/i }).click();
  await page.locator(".answer-card .prose-mindwick").waitFor({ timeout: 15000 });
  const homeworkAnswer = await page.locator(".answer-card").innerText();
  check(
    homeworkAnswer.includes("Final answer") &&
      /x\s*=\s*6/.test(homeworkAnswer) &&
      homeworkAnswer.includes("Unlimited") &&
      homeworkAnswer.includes("Saved to your Library"),
    "Homework tab returns a worked step-by-step answer marked Unlimited and saves it to the Library",
  );

  const aiBeforeHomework = await (await context.request.get(`${BASE}/api/me`)).json();
  let homeworkStatuses = [];
  for (let i = 0; i < 6; i += 1) {
    const hwRes = await context.request.post(`${BASE}/api/homework`, {
      data: { subject: "Math", question: "Solve 2x + 5 = 17" },
    });
    homeworkStatuses.push(hwRes.status());
  }
  const aiAfterHomework = await (await context.request.get(`${BASE}/api/me`)).json();
  check(
    homeworkStatuses.every((status) => status === 200) &&
      aiAfterHomework.user.aiUsesCount === aiBeforeHomework.user.aiUsesCount,
    "Homework help is unlimited (6 calls in a row succeed on Free) and does not consume the Ask meter",
  );
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(120);
  await page.screenshot({ path: `${EVIDENCE}/homework-1440.png`, fullPage: true });

  await page.getByRole("tab", { name: /Humanizer & voice/ }).click();
  await page.locator(".voice-card").waitFor();
  await page.locator("#voice-sample").fill(
    "I really like biology because it explains how living things work. I don't always understand the diagrams at first, but I keep asking questions until they make sense. My favourite part is learning about cells and how they talk to each other.",
  );
  await page.getByRole("button", { name: /Learn my voice/i }).click();
  await page.locator(".voice-profile").waitFor({ timeout: 5000 });
  const voiceProfileText = await page.locator(".voice-profile").innerText();
  check(
    voiceProfileText.includes("How you write") &&
      /words\/sentence/i.test(voiceProfileText) &&
      /contractions/i.test(voiceProfileText) &&
      (await page.locator(".humanize-card").isVisible()),
    "Homework Writing tab analyses the student's own sample and embeds the AI Humanizer",
  );
  check(
    await page.evaluate(() => Object.keys(localStorage).some((key) => key.startsWith("mindwick_voice_v1:"))),
    "Writing voice profile is saved locally per user",
  );
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(120);
  await page.screenshot({ path: `${EVIDENCE}/homework-writing-1440.png`, fullPage: true });
  await page.locator(".side-nav").getByRole("link", { name: "Today" }).click();
  await page.waitForURL("**/app");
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
  check(
    await page.locator(".humanize-voice-active").isVisible(),
    "Standalone Humanizer shows that the saved writing voice will be used",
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
  check(
    (await page.locator(".humanize-meta").innerText()).includes("Auto-saved on this device"),
    "Humanizer tells the user the draft is auto-saved on this device",
  );
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${EVIDENCE}/humanizer-1440.png`, fullPage: true });

  // Leaving the Humanizer tab and coming back must not reset the draft or the rewrite.
  await page.locator(".side-nav").getByRole("link", { name: "Planner" }).click();
  await page.waitForURL("**/app/planner");
  await page.locator(".side-nav").getByRole("link", { name: "Humanizer" }).click();
  await page.waitForURL("**/app/humanizer");
  await page.locator(".humanize-output").waitFor({ timeout: 8000 });
  check(
    (await page.locator("#humanize-input").inputValue()) === humanizeSample &&
      (await page.locator(".humanize-output").innerText()) === humanized,
    "Humanizer draft and rewrite persist after leaving and returning to the tab",
  );

  // A rewrite started before switching tabs should finish in the background and show on return.
  await page.route("**/api/humanize", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1200));
    await route.continue();
  });
  await page.getByRole("button", { name: /Humanize my writing/i }).click();
  await page.locator(".side-nav").getByRole("link", { name: "Today" }).click();
  await page.waitForURL("**/app");
  await page.waitForTimeout(500);
  await page.locator(".side-nav").getByRole("link", { name: "Humanizer" }).click();
  await page.waitForURL("**/app/humanizer");
  await page.locator(".humanize-output").waitFor({ timeout: 10000 });
  await page.waitForFunction(
    () => document.querySelector(".usage-card-top")?.textContent?.includes("1 of 3 rewrites left today"),
    null,
    { timeout: 8000 },
  );
  await page.unroute("**/api/humanize");
  check(true, "A rewrite keeps running in the background after leaving the tab and appears when returning");

  for (let attempt = 0; attempt < 1; attempt += 1) {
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

  /* 4. Ask MindWick + free cap + demo upgrade */
  await page.locator(".side-nav").getByRole("link", { name: /Ask MindWick/ }).click();
  await page.waitForURL("**/app/ask");
  await page.locator(".ask-card").waitFor();
  await page.locator(".sample-chip").filter({ hasText: "Solve 2x + 5 = 17" }).click();
  await page.getByRole("button", { name: /Help me learn/i }).click();
  await page.locator(".answer-card .prose-mindwick").waitFor({ timeout: 10000 });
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
  const quiz = page.locator(".quiz-player");
  await quiz.waitFor({ timeout: 10000 });
  const firstQuizText = await quiz.innerText();
  check(
    firstQuizText.includes("Question 1 of 5") &&
      firstQuizText.includes("Solve x + 7 = 12.") &&
      !firstQuizText.includes("Answer key") &&
      (await page.locator(".answer-card .prose-mindwick").count()) === 0,
    "Quiz opens as a clean interactive card without showing the answer key up front",
  );
  await quiz.locator(".quiz-option").filter({ hasText: "x = 7" }).click();
  await quiz.getByRole("button", { name: /Check answer/i }).click();
  await quiz.getByText("Not quite").waitFor({ timeout: 4000 });
  const wrongQuizText = await quiz.innerText();
  check(
    wrongQuizText.includes("Not quite") && !wrongQuizText.includes("Answer:") && !wrongQuizText.includes("Correct!"),
    "A wrong quiz answer tells you to try again without revealing the answer key",
  );
  await quiz.locator(".quiz-option").filter({ hasText: "x = 5" }).click();
  await quiz.getByRole("button", { name: /Check answer/i }).click();
  await quiz.getByText("Correct!").waitFor({ timeout: 4000 });
  await quiz.getByRole("button", { name: /Next question/i }).click();
  await page.waitForFunction(() => document.querySelector(".quiz-count")?.textContent?.includes("Question 2 of 5"));
  await quiz.locator(".quiz-option").filter({ hasText: "x = 6" }).click();
  await quiz.getByRole("button", { name: /Check answer/i }).click();
  await quiz.getByText("Correct!").waitFor({ timeout: 4000 });
  await page.screenshot({ path: `${EVIDENCE}/quiz-1440.png`, fullPage: true });
  await quiz.getByRole("button", { name: /Next question/i }).click();
  await page.waitForFunction(() => document.querySelector(".quiz-count")?.textContent?.includes("Question 3 of 5"));
  await quiz.locator(".quiz-option").filter({ hasText: "x = 4" }).click();
  await quiz.getByRole("button", { name: /Check answer/i }).click();
  await quiz.getByRole("button", { name: /Show answer/i }).click();
  check(
    (await quiz.innerText()).includes("Answer: C. x = 5"),
    "Show answer reveals the answer only after the student asks for it",
  );
  await quiz.getByRole("button", { name: /Next question/i }).click();
  await page.waitForFunction(() => document.querySelector(".quiz-count")?.textContent?.includes("Question 4 of 5"));
  await quiz.locator(".quiz-option").filter({ hasText: "x = 5" }).click();
  await quiz.getByRole("button", { name: /Check answer/i }).click();
  await quiz.getByRole("button", { name: /Show answer/i }).click();
  check((await quiz.innerText()).includes("Answer: A. x = 4"), "Quiz question 4 reveals the right option when asked");
  await quiz.getByRole("button", { name: /Next question/i }).click();
  await page.waitForFunction(() => document.querySelector(".quiz-count")?.textContent?.includes("Question 5 of 5"));
  await quiz.locator(".quiz-option").filter({ hasText: "x = 5" }).click();
  await quiz.getByRole("button", { name: /Check answer/i }).click();
  await quiz.getByRole("button", { name: /Show answer/i }).click();
  check((await quiz.innerText()).includes("Answer: D. x = 6"), "Quiz question 5 reveals the right option when asked");
  await quiz.getByRole("button", { name: /See results/i }).click();
  await quiz.getByText("Quiz complete.").waitFor({ timeout: 4000 });
  check(
    (await quiz.innerText()).includes("1 of 5") && (await quiz.innerText()).includes("3 answers were revealed"),
    "Quiz ends with a clear first-try score and count of revealed answers",
  );
  await page.screenshot({ path: `${EVIDENCE}/quiz-summary-1440.png`, fullPage: true });

  await page.getByRole("button", { name: "Explain photosynthesis", exact: true }).click();
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const okResponse = page.waitForResponse(
      (res) => res.url().includes("/api/ai/ask") && res.status() === 200,
      { timeout: 10000 },
    );
    await page.getByRole("button", { name: /Help me learn/i }).click();
    await okResponse;
    await page.waitForFunction(
      () => document.querySelector(".answer-card .prose-mindwick")?.textContent?.includes("Photosynthesis"),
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
  check((await upgrade.innerText()).includes("Unlock MindWick Plus"), "6th AI help of the day triggers the upgrade dialog");
  await page.screenshot({ path: `${EVIDENCE}/upgrade-modal-1440.png` });

  const noCardRes = await context.request.post(`${BASE}/api/billing/checkout`, {
    data: { interval: "monthly" },
  });
  const noCardBody = await noCardRes.json();
  check(
    noCardRes.status() === 400 && noCardBody.code === "CARD_REQUIRED",
    "Starting the free trial without card details is rejected with CARD_REQUIRED",
  );

  await upgrade.getByRole("button", { name: /Start 1-day free trial/i }).click();
  const demoCardBox = upgrade.locator(".demo-card-box");
  await demoCardBox.waitFor({ timeout: 5000 });
  check(
    (await demoCardBox.innerText()).includes("Card required for the free trial") &&
      (await demoCardBox.innerText()).includes("never enter a real card"),
    "Free trial checkout requires a card before it can start (safe demo test-card form when Stripe keys are absent)",
  );
  await upgrade.getByRole("button", { name: /Add card & start 1-day free trial/i }).click();
  await upgrade.locator(".form-error").waitFor({ timeout: 4000 });
  check(
    (await upgrade.locator(".form-error").innerText()).includes("Add the name on the card"),
    "The trial will not start until the card fields are filled",
  );
  await page.screenshot({ path: `${EVIDENCE}/upgrade-card-required-1440.png` });
  await upgrade.getByRole("button", { name: /Use test card/i }).click();
  check(
    (await upgrade.locator("#demo-card-number").inputValue()) === "4242 4242 4242 4242",
    "Use test card fills the demo card fields for easy testing",
  );
  await upgrade.getByRole("button", { name: /Add card & start 1-day free trial/i }).click();
  await page.getByRole("dialog").waitFor({ state: "detached", timeout: 10000 });
  await waitText(page.locator(".toast"), "MindWick Plus is active");
  await page.waitForFunction(
    () => document.querySelector(".usage-card")?.textContent?.includes("Unlimited AI help"),
    { timeout: 8000 },
  );
  check(true, "Demo checkout with a test card activates the 1-day trial and removes the cap");

  const upgradedAsk = page.waitForResponse(
    (res) => res.url().includes("/api/ai/ask") && res.status() === 200,
    { timeout: 10000 },
  );
  await page.getByRole("button", { name: /Help me learn/i }).click();
  await upgradedAsk;
  await page.waitForFunction(
    () => document.querySelector(".answer-card .prose-mindwick")?.textContent?.includes("Photosynthesis"),
    null,
    { timeout: 10000 },
  );
  check(true, "AI help succeeds after upgrading");

  // Interactive flashcards parse the tutor's table into a flip deck.
  await page.locator(".ask-mode").filter({ hasText: "Flashcards" }).click();
  await page.locator(".ask-mode.is-active").filter({ hasText: "Flashcards" }).waitFor({ timeout: 4000 });
  await page.locator("#ask-question").fill("Photosynthesis");
  await page.getByRole("button", { name: /Help me learn/i }).click();
  const deck = page.locator(".flashcard-deck");
  await deck.waitFor({ timeout: 10000 });
  const firstCardFront = await deck.locator(".flashcard").innerText();
  check(
    (await deck.locator(".flashcard-count").innerText()).includes("Card 1 of 8") &&
      /front/i.test(firstCardFront) &&
      firstCardFront.includes("Overall equation"),
    "Flashcards render as a clean 8-card flip deck instead of a raw Markdown table",
  );
  await deck.locator(".flashcard").click();
  const firstCardBack = await deck.locator(".flashcard").innerText();
  check(
    /back/i.test(firstCardBack) && firstCardBack.includes("6CO₂") && !firstCardFront.includes("6CO₂"),
    "Flashcard front hides the answer until the card is flipped",
  );
  await deck.getByRole("button", { name: /Next card/i }).click();
  check(
    (await deck.locator(".flashcard-count").innerText()).includes("Card 2 of 8") &&
      /front/i.test(await deck.locator(".flashcard").innerText()),
    "Flashcard Next moves to the next card and resets the flip",
  );
  await deck.getByRole("button", { name: /Flip card/i }).click();
  check((await deck.locator(".flashcard").innerText()).includes("Chloroplast"), "Flashcard Flip card reveals the back");
  await page.screenshot({ path: `${EVIDENCE}/flashcards-1440.png`, fullPage: true });

  // MindWick Plus raises the Humanizer allowance to 30 a day.
  await page.locator(".side-nav").getByRole("link", { name: "Humanizer" }).click();
  await page.waitForURL("**/app/humanizer");
  await page.locator(".humanize-card").waitFor();
  check(
    (await page.locator(".usage-card-top").innerText()).includes("27 of 30 rewrites left today"),
    "MindWick Plus raises the humanizer allowance to 30 a day",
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
  for (let index = 0; index < 5; index += 1) {
    await googleDialog.getByRole("button", { name: "Next", exact: true }).click();
  }
  check(
    (await googleDialog.innerText()).includes("Connect school stuff — 6 tiny steps") &&
      (await googleDialog.innerText()).includes("Step 6 of 6") &&
      (await googleDialog.locator(".setup-copy-row code").innerText()).endsWith("/api/auth/google/callback"),
    "Google setup guide shows clickable steps and the exact redirect address",
  );
  await googleDialog.getByRole("button", { name: "Close dialog" }).click();
  await googleDialog.waitFor({ state: "detached" });

  /* 6A. Apps & APIs accordion: Google, Microsoft, Schoology, Canvas, Moodle, more */
  check(
    (await page.locator(".apps-hub").isVisible()) &&
      (await page.locator(".provider-section").count()) === 6 &&
      (await page.locator(".provider-summary-text strong").allInnerTexts()).join("|").includes("Microsoft 365 & Education") &&
      (await page.locator(".provider-summary-text strong").allInnerTexts()).join("|").includes("Schoology"),
    "Connectors has expandable Apps & APIs sections for Google, Microsoft, Schoology, Canvas, Moodle + More",
  );
  const msSection = page.locator("#provider-microsoft");
  check(!(await msSection.locator(".provider-api-row").first().isVisible()), "Provider API menus start collapsed");
  await msSection.locator("summary").click();
  await msSection.locator(".provider-api-row").first().waitFor({ timeout: 5000 });
  const msText = await msSection.innerText();
  check(
    (await msSection.locator(".provider-api-row").count()) === 6 &&
      msText.includes("Outlook Mail") &&
      msText.includes("Outlook Calendar") &&
      msText.includes("OneDrive & Office files") &&
      msText.includes("Microsoft Teams") &&
      msText.includes("Microsoft To Do") &&
      msText.includes("Mail.Read") &&
      (await msSection.locator("#ms-client-id").isVisible()) &&
      (await msSection.locator(".provider-copy-row code").innerText()).endsWith("/api/auth/microsoft/callback"),
    "Clicking Microsoft expands a dropdown menu of its 6 APIs, redirect URI and API-key fields",
  );
  await page.screenshot({ path: `${EVIDENCE}/apps-microsoft-1440.png`, fullPage: true });
  await msSection.locator("#ms-client-id").fill("11111111-2222-3333-4444-555555555555");
  await msSection.locator("#ms-client-secret").fill("ms-secret-value");
  await msSection.getByRole("button", { name: /Save Microsoft keys/i }).click();
  await waitText(page.locator(".toast"), "Microsoft keys saved");
  await msSection.getByRole("button", { name: /Connect Microsoft/i }).waitFor({ timeout: 8000 });
  check(true, "Saving Microsoft keys flips the section to Connect Microsoft");
  const msAuthRes = await context.request.get(`${BASE}/api/auth/microsoft`, { maxRedirects: 0 });
  const msAuthLoc = msAuthRes.headers().location ?? "";
  check(
    msAuthRes.status() === 307 &&
      msAuthLoc.startsWith("https://login.microsoftonline.com/common/oauth2/v2.0/authorize") &&
      msAuthLoc.includes("client_id=11111111-2222-3333-4444-555555555555") &&
      decodeURIComponent(msAuthLoc).includes("/api/auth/microsoft/callback"),
    "Microsoft OAuth start builds the Entra authorize URL with the right client ID and redirect URI",
  );

  const schSection = page.locator("#provider-schoology");
  await schSection.locator("summary").click();
  await schSection.locator(".provider-api-row").first().waitFor({ timeout: 5000 });
  const schText = await schSection.innerText();
  check(
    (await schSection.locator(".provider-api-row").count()) === 5 &&
      schText.includes("Courses & sections") &&
      schText.includes("Assignments") &&
      schText.includes("Grades & submissions") &&
      schText.includes("Calendar & events") &&
      (await schSection.locator(".provider-copy-row code").innerText()).endsWith("/api/auth/schoology/callback"),
    "Clicking Schoology expands its API menu and callback URL",
  );
  const schBefore = await context.request.get(`${BASE}/api/auth/schoology`, { maxRedirects: 0 });
  check(
    schBefore.status() === 307 && (schBefore.headers().location ?? "").includes("appError=schoology_not_configured"),
    "Schoology connect explains the one-time API-key setup first",
  );
  await schSection.locator("#sch-consumer-key").fill("sch-test-key");
  await schSection.locator("#sch-consumer-secret").fill("sch-test-secret");
  await schSection.getByRole("button", { name: /Save Schoology keys/i }).click();
  await waitText(page.locator(".toast"), "Schoology keys saved");
  await schSection.getByRole("button", { name: /Connect Schoology/i }).waitFor({ timeout: 8000 });
  check(true, "Saving Schoology keys flips the section to Connect Schoology");

  // Local mock Canvas + Moodle servers verify token-based connections end-to-end.
  const appMockRequests = [];
  const appMock = http.createServer((req, res) => {
    const url = new URL(req.url ?? "/", "http://127.0.0.1:3998");
    appMockRequests.push(url.pathname);
    if (url.pathname === "/api/v1/users/self") {
      if (req.headers.authorization === "Bearer canvas-test-token") {
        res.writeHead(200, { "content-type": "application/json" });
        res.end(JSON.stringify({ id: 7, name: "Ethan Canvas", login_id: "ethan@example.com" }));
      } else {
        res.writeHead(401, { "content-type": "application/json" });
        res.end(JSON.stringify({ errors: ["Invalid access token"] }));
      }
      return;
    }
    if (url.pathname === "/webservice/rest/server.php") {
      if (url.searchParams.get("wstoken") === "moodle-test-token" && url.searchParams.get("wsfunction") === "core_webservice_get_site_info") {
        res.writeHead(200, { "content-type": "application/json" });
        res.end(JSON.stringify({ sitename: "Greenwood Moodle", fullname: "Ethan Moodle", username: "ethan" }));
      } else {
        res.writeHead(200, { "content-type": "application/json" });
        res.end(JSON.stringify({ exception: "Invalid token", errorcode: "invalidtoken" }));
      }
      return;
    }
    res.writeHead(404);
    res.end();
  });
  await new Promise((resolve, reject) => {
    appMock.once("error", reject);
    appMock.listen(3998, "127.0.0.1", resolve);
  });
  try {
    const canvasSection = page.locator("#provider-canvas");
    await canvasSection.locator("summary").click();
    await canvasSection.locator(".provider-api-row").first().waitFor({ timeout: 5000 });
    check(
      (await canvasSection.locator(".provider-api-row").count()) === 5 &&
        (await canvasSection.innerText()).includes("Courses") &&
        (await canvasSection.innerText()).includes("Assignments"),
      "Clicking Canvas expands its API menu and token form",
    );
    await canvasSection.locator("#canvas-url").fill("http://127.0.0.1:3998");
    await canvasSection.locator("#canvas-token").fill("canvas-test-token");
    await canvasSection.getByRole("button", { name: /Connect Canvas/i }).click();
    await waitText(page.locator(".toast"), "Canvas connected");
    await canvasSection.locator(".provider-connected-box").waitFor({ timeout: 8000 });
    check(
      (await canvasSection.locator(".provider-connected-box").innerText()).includes("Ethan Canvas") &&
        (await canvasSection.locator(".provider-status").first().innerText()).includes("Connected"),
      "Canvas connects with a personal token and shows the verified account",
    );

    const moodleSection = page.locator("#provider-moodle");
    await moodleSection.locator("summary").click();
    await moodleSection.locator(".provider-api-row").first().waitFor({ timeout: 5000 });
    check(
      (await moodleSection.locator(".provider-api-row").count()) === 5 &&
        (await moodleSection.innerText()).includes("Moodle web service token"),
      "Clicking Moodle expands its API menu and token form",
    );
    await moodleSection.locator("#moodle-url").fill("http://127.0.0.1:3998");
    await moodleSection.locator("#moodle-token").fill("moodle-test-token");
    await moodleSection.getByRole("button", { name: /Connect Moodle/i }).click();
    await waitText(page.locator(".toast"), "Moodle connected");
    await moodleSection.locator(".provider-connected-box").waitFor({ timeout: 8000 });
    check(
      (await moodleSection.locator(".provider-connected-box").innerText()).includes("Ethan Moodle") &&
        appMockRequests.includes("/api/v1/users/self") &&
        appMockRequests.includes("/webservice/rest/server.php"),
      "Moodle connects with a web service token and verifies through Moodle's REST endpoint",
    );
    const meApps = await (await context.request.get(`${BASE}/api/me`)).json();
    check(
      meApps.user.canvasConnected === true &&
        meApps.user.moodleConnected === true &&
        meApps.config.microsoftConfigured === true &&
        meApps.config.schoologyConfigured === true,
      "Connected apps and saved provider keys are exposed through /api/me config",
    );

    const moreSection = page.locator("#provider-more");
    await moreSection.locator("summary").click();
    const moreText = await moreSection.innerText();
    check(
      moreText.includes("Clever") &&
        moreText.includes("PowerSchool") &&
        moreText.includes("Infinite Campus") &&
        moreText.includes("Blackboard") &&
        moreText.includes("Request an app"),
      "More apps dropdown lists the roadmap and a request link",
    );
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(120);
    await page.screenshot({ path: `${EVIDENCE}/apps-connectors-1440.png`, fullPage: true });
  } finally {
    await new Promise((resolve) => appMock.close(resolve));
  }

  /* 6B. Suggestions */
  await page.locator(".side-nav").getByRole("link", { name: /Suggestions/ }).click();
  await page.waitForURL("**/app/suggestions");
  await page.locator(".suggestion-card").first().waitFor({ timeout: 15000 });
  const animalCard = page.locator(".suggestion-card").filter({ hasText: "Science test on animals" }).first();
  check(
    (await animalCard.locator("h3").innerText()).includes("MindWick assumes you have an upcoming Science test on animals"),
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

  await page.getByRole("button", { name: /MindWick missed a test/i }).click();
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
  check(
    await page.locator(".library-card-body .flashcard-deck").first().isVisible(),
    "Saved flashcards open as an interactive deck inside the Library",
  );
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
  check(
    (await page.locator(".plan-card-settings").innerText()).includes("MindWick Plus") &&
      (await page.locator(".plan-card-settings .trial-plan-note").innerText()).includes("1-day free trial is active"),
    "Settings reflects the active Plus plan and its 1-day free trial",
  );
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
    aiDialogText.includes("Connect AI in 3 tiny steps") &&
      aiDialogText.includes("Open NVIDIA API keys") &&
      aiDialogText.includes("Good to know") &&
      /trial/i.test(aiDialogText),
    "AI setup guide explains NVIDIA's free key in 3 tiny steps with honest fine print",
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

  // 8-hour trial warning: move the demo trial to 7 hours from now and reload Settings → Plan.
  const trialStore = readStoreFile();
  const demoUser = trialStore.users.find((u) => u.email === "sample@preview.mindwick.ai");
  check(
    Boolean(demoUser && demoUser.plan === "plus" && demoUser.planTrialEndsAt),
    "Demo upgrade starts a 1-day trial with a trial-end timestamp",
  );
  demoUser.planTrialEndsAt = new Date(Date.now() + 7 * 60 * 60 * 1000).toISOString();
  writeStoreFile(trialStore);
  await page.goto(`${BASE}/app/settings?tab=plan`, { waitUntil: "networkidle" });
  await page.locator(".trial-banner").waitFor({ timeout: 8000 });
  const trialBanner = await page.locator(".trial-banner").innerText();
  check(
    /Free trial ends in about 7 hours/i.test(trialBanner) &&
      /\$4\.99\/month|\$34\.99\/year/.test(trialBanner) &&
      /Manage or cancel/i.test(trialBanner),
    "8-hour warning banner shows hours left, the charge amount and a cancel link",
  );
  const trialPlanText = await page.locator(".plan-card-settings").innerText();
  check(
    /Trial ends in about 7 hours/i.test(trialPlanText) && /8 hours before the charge/i.test(trialPlanText),
    "Settings → Plan shows the trial end, charge and 8-hour reminder",
  );
  await page.screenshot({ path: `${EVIDENCE}/trial-warning-1440.png`, fullPage: true });

  // Optional: verify the exact NVIDIA request payload against a local mock when the server was
  // started with NVIDIA_BASE_URL=http://127.0.0.1:3999/v1 (run with MOCK_NVIDIA=1).
  if (process.env.MOCK_NVIDIA === "1") {
    const nvidiaRequests = [];
    const mock = http.createServer((req, res) => {
      let raw = "";
      req.on("data", (chunk) => {
        raw += chunk;
      });
      req.on("end", () => {
        let body = {};
        try {
          body = JSON.parse(raw || "{}");
        } catch {
          // keep empty body
        }
        nvidiaRequests.push({ url: req.url, auth: req.headers.authorization, body });
        const valid =
          req.url === "/v1/chat/completions" &&
          req.headers.authorization === "Bearer nvapi-mock-key" &&
          typeof body.temperature === "number" &&
          body.temperature > 0 &&
          body.temperature <= 1 &&
          typeof body.top_p === "number" &&
          body.chat_template_kwargs?.enable_thinking === false;
        if (!valid) {
          res.writeHead(422, { "content-type": "application/json" });
          res.end(JSON.stringify({ error: "mock NVIDIA rejected request settings" }));
          return;
        }
        res.writeHead(200, { "content-type": "application/json" });
        res.end(JSON.stringify({ choices: [{ message: { content: "ready" }, finish_reason: "stop" }] }));
      });
    });
    await new Promise((resolve, reject) => {
      mock.once("error", reject);
      mock.listen(3999, "127.0.0.1", resolve);
    });
    try {
      const savedRes = await context.request.post(`${BASE}/api/setup/ai`, {
        data: { apiKey: "nvapi-mock-key" },
      });
      const saved = { status: savedRes.status(), body: await savedRes.json() };
      check(
        saved.status === 200 && saved.body.config?.aiConfigured === true && nvidiaRequests.length === 1,
        "A valid NVIDIA key is tested with a real request before saving",
      );
      const sent = nvidiaRequests[0];
      check(
        sent.body.model === "nvidia/nemotron-3-ultra-550b-a55b" &&
          sent.body.temperature > 0 &&
          sent.body.top_p === 0.95 &&
          sent.body.chat_template_kwargs?.enable_thinking === false,
        "NVIDIA test call sends a valid temperature (> 0), top_p and disables reasoning thinking",
      );
      const removedRes = await context.request.delete(`${BASE}/api/setup/ai`);
      const removed = { status: removedRes.status(), body: await removedRes.json() };
      check(
        removed.status === 200 && removed.body.config?.aiConfigured === false,
        "The NVIDIA key can be removed again, returning the app to the connection gate",
      );
    } finally {
      await new Promise((resolve) => mock.close(resolve));
    }
  }

  /* 10. Auth guard, OAuth error messages + logout */
  const oauthErrRes = await context.request.get(`${BASE}/api/auth/google/callback?error=org_internal`, {
    maxRedirects: 0,
  });
  check(
    oauthErrRes.status() === 307 && (oauthErrRes.headers().location ?? "").includes("/login?error=google_org_internal"),
    "OAuth callback maps Google error codes to actionable login messages",
  );
  const anon = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const anonPage = await anon.newPage();
  await anonPage.goto(`${BASE}/login?error=google_redirect`, { waitUntil: "domcontentloaded" });
  check(
    /redirect address doesn't match/i.test(await anonPage.locator(".auth-error").innerText()) &&
      /step 6/i.test(await anonPage.locator(".auth-error").innerText()),
    "Login page explains how to fix a redirect_uri_mismatch error",
  );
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
