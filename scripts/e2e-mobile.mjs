/**
 * MindWick mobile smoke + screenshot pass (390×844, talk-back sizes).
 * Requires: production server at http://localhost:3000 and a clean demo store.
 * Run: node scripts/e2e-mobile.mjs
 */
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright-core";

const BASE = process.env.BASE_URL || "http://localhost:3000";
const CHROME =
  process.env.CHROME_PATH || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const EVIDENCE = "reports/design-evidence";
const STORE_PATH = path.resolve(process.cwd(), "data", "store.json");

function check(condition, message) {
  assert.ok(condition, `CHECK FAILED: ${message}`);
  console.log(`✓ ${message}`);
}

const browser = await chromium.launch({
  executablePath: CHROME,
  headless: true,
  args: ["--no-sandbox"],
});

const errors = [];

// Public landing + login at mobile width.
// DPR 1 for the long marketing page keeps full-page captures below Chromium's texture limit.
const publicCtx = await browser.newContext({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 1,
  isMobile: true,
  hasTouch: true,
});
const pub = await publicCtx.newPage();
pub.on("pageerror", (e) => errors.push(`public pageerror: ${e.message}`));
await pub.goto(`${BASE}/`, { waitUntil: "networkidle" });
await pub.screenshot({ path: `${EVIDENCE}/landing-390.png`, fullPage: true });
const landingOverflow = await pub.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
check(landingOverflow <= 1, `Landing has no horizontal overflow at 390px (overflow ${landingOverflow}px)`);
await pub.goto(`${BASE}/login`, { waitUntil: "networkidle" });
await pub.screenshot({ path: `${EVIDENCE}/login-390.png`, fullPage: true });
const loginOverflow = await pub.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
check(loginOverflow <= 1, `Login has no horizontal overflow at 390px (overflow ${loginOverflow}px)`);
await publicCtx.close();

// Connection gate + setup wizards at mobile width (seeded real account, no connections).
const store = fs.existsSync(STORE_PATH)
  ? JSON.parse(fs.readFileSync(STORE_PATH, "utf8"))
  : { users: [], sessions: {}, tasks: [], focusSessions: [], studySessions: [], reportedTests: [], connectorCache: {}, settings: {} };
store.users.push({
  id: "u_gate_mobile",
  name: "Mobile Gate Tester",
  email: "gate-mobile@example.com",
  grade: "Grade 9",
  mode: "copilot",
  plan: "free",
  aiUsesDate: "2026-01-01",
  aiUsesCount: 0,
  isDemo: false,
  createdAt: new Date().toISOString(),
});
store.sessions.s_gate_mobile = "u_gate_mobile";
fs.mkdirSync(path.dirname(STORE_PATH), { recursive: true });
fs.writeFileSync(STORE_PATH, JSON.stringify(store, null, 2));

const gateCtx = await browser.newContext({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
});
await gateCtx.addCookies([{ name: "mindwick_session", value: "s_gate_mobile", url: BASE }]);
const gatePage = await gateCtx.newPage();
gatePage.on("pageerror", (e) => errors.push(`gate pageerror: ${e.message}`));
await gatePage.goto(`${BASE}/app`, { waitUntil: "networkidle" });
await gatePage.locator(".gate-card").waitFor({ timeout: 15000 });
const gateOverflow = await gatePage.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
check(gateOverflow <= 1, `Connect gate has no horizontal overflow at 390px (overflow ${gateOverflow}px)`);
await gatePage.screenshot({ path: `${EVIDENCE}/gate-390.png`, fullPage: true });

check(
  (await gatePage.locator(".gate-progress").innerText()).includes("0 of 2 connected."),
  "Mobile gate shows progress (0 of 2 connected)",
);
await gatePage.getByRole("button", { name: /Set up Google/i }).click();
const mobileGoogle = gatePage.getByRole("dialog");
await mobileGoogle.waitFor();
check((await mobileGoogle.innerText()).includes("Step 1 of 6"), "Google wizard opens on mobile");
const googleOverflow = await gatePage.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
check(googleOverflow <= 1, `Google wizard step 1 has no horizontal overflow at 390px (overflow ${googleOverflow}px)`);
await gatePage.screenshot({ path: `${EVIDENCE}/google-guide-step1-390.png` });
for (let i = 0; i < 4; i += 1) {
  await mobileGoogle.getByRole("button", { name: "Next", exact: true }).click();
}
check((await mobileGoogle.innerText()).includes("Step 5 of 6"), "Google wizard advances to the Data Access scopes step on mobile");
const scopeOverflow = await gatePage.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
check(scopeOverflow <= 1, `Google wizard scopes step has no horizontal overflow at 390px (overflow ${scopeOverflow}px)`);
await gatePage.screenshot({ path: `${EVIDENCE}/google-guide-step5-390.png` });
await mobileGoogle.getByRole("button", { name: "Next", exact: true }).click();
check(
  (await mobileGoogle.innerText()).includes("Step 6 of 6") &&
    (await mobileGoogle.getByRole("button", { name: /Paste/i }).count()) === 2,
  "Google wizard step 6 offers Paste buttons on mobile for Client ID and secret",
);
const step6Overflow = await gatePage.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
check(step6Overflow <= 1, `Google wizard step 6 has no horizontal overflow at 390px (overflow ${step6Overflow}px)`);
await gatePage.screenshot({ path: `${EVIDENCE}/google-guide-step6-390.png` });
await mobileGoogle.getByRole("button", { name: "Close dialog" }).click();
await mobileGoogle.waitFor({ state: "detached" });

await gatePage.getByRole("button", { name: /Connect AI brain/i }).click();
const mobileAi = gatePage.getByRole("dialog");
await mobileAi.waitFor();
check(
  (await mobileAi.innerText()).includes("Connect AI in 3 tiny steps") &&
    (await mobileAi.getByRole("button", { name: "Paste", exact: true }).count()) === 1,
  "AI wizard opens on mobile with a one-tap Paste button",
);
const aiOverflow = await gatePage.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
check(aiOverflow <= 1, `AI wizard has no horizontal overflow at 390px (overflow ${aiOverflow}px)`);
await gatePage.screenshot({ path: `${EVIDENCE}/ai-guide-390.png` });
await mobileAi.getByRole("button", { name: "Close dialog" }).click();
await gateCtx.close();

// Authenticated sample preview at mobile width.
const ctx = await browser.newContext({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
});
const page = await ctx.newPage();
page.on("pageerror", (e) => errors.push(`app pageerror: ${e.message}`));
await page.goto(`${BASE}/api/auth/demo?next=/app`, { waitUntil: "networkidle" });
await page.locator(".now-card").waitFor({ timeout: 15000 });

check(await page.locator(".preview-banner").isVisible(), "Sample preview banner is visible on mobile");
check((await page.locator(".page-greeting").innerText()).includes("Sample preview."), "Mobile sample preview greeting is labelled");
check(await page.locator(".bottom-nav").isVisible(), "Bottom navigation is visible on mobile");
check(!(await page.locator(".sidebar").isVisible()), "Desktop sidebar is hidden on mobile");
check((await page.locator(".now-card").boundingBox())?.width <= 390, "Now card fits the mobile viewport");
await page.waitForTimeout(500);
await page.screenshot({ path: `${EVIDENCE}/today-390-viewport.png` });
check((await page.getByRole("tab", { name: "Now" }).getAttribute("aria-selected")) === "true", "Today opens on the Now tab");
await page.getByRole("tab", { name: "School" }).click();
await page.locator(".inbox-card").waitFor();
check((await page.locator(".inbox-card .brand-logo img").first().getAttribute("src")) === "/logos/gmail.svg", "School tab shows the inbox with the real Gmail logo");
const schoolOverflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
check(schoolOverflow <= 1, `Today School tab has no horizontal overflow at 390px (overflow ${schoolOverflow}px)`);
await page.screenshot({ path: `${EVIDENCE}/today-school-390-viewport.png` });
await page.getByRole("tab", { name: "Now" }).click();
await page.locator(".now-card").waitFor();

async function visit(name, path, waitFor, action) {
  await page.goto(`${BASE}${path}`, { waitUntil: "networkidle" });
  if (waitFor) await page.locator(waitFor).first().waitFor({ timeout: 15000 });
  if (action) await action();
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(350);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  check(overflow <= 1, `${name} has no page-level horizontal overflow at 390px (overflow ${overflow}px)`);
  await page.screenshot({ path: `${EVIDENCE}/${name}-390.png`, fullPage: true });
}

await visit("today", "/app", ".now-card");
check((await page.locator(".bottom-nav").innerText()).includes("Homework"), "Bottom navigation includes the Homework tab");
check((await page.locator(".bottom-nav").innerText()).includes("Humanizer"), "Bottom navigation includes the Humanizer tab");
await visit("homework", "/app/homework", ".homework-card", async () => {
  await page.locator(".sample-chip").filter({ hasText: "Solve 2x + 5 = 17" }).click();
  await page.getByRole("button", { name: /Help me learn/i }).click();
  await page.locator(".answer-card .prose-mindwick").waitFor({ timeout: 15000 });
});
check((await page.locator(".page-head").innerText()).includes("Unlimited homework help"), "Mobile Homework shows unlimited help and returns an answer");
await visit("homework-writing", "/app/homework?tab=writing", ".voice-card", async () => {
  await page.locator("#voice-sample").fill(
    "I really like biology because it explains how living things work. I don't always understand the diagrams at first, but I keep asking questions until they make sense.",
  );
  await page.getByRole("button", { name: /Learn my voice/i }).click();
  await page.locator(".voice-profile").waitFor({ timeout: 5000 });
});
check(await page.locator(".voice-profile").isVisible(), "Mobile Writing tab learns a voice profile and shows the embedded Humanizer");
await visit("suggestions", "/app/suggestions", ".suggestion-card");
await page.locator(".suggestion-card").first().waitFor();
await page.waitForTimeout(400);
await page.screenshot({ path: `${EVIDENCE}/suggestions-390-viewport.png` });
await visit("humanizer", "/app/humanizer", ".humanize-card", async () => {
  await page.getByRole("button", { name: /Try an example/i }).click();
  await page.getByRole("button", { name: /Humanize my writing/i }).click();
  await page.locator(".humanize-output").waitFor({ timeout: 15000 });
});
check(true, "Humanizer runs on mobile and returns a rewrite");
await visit("planner", "/app/planner", ".week-scroller");
await visit("connectors", "/app/connectors", "#conn-gmail", async () => {
  await page.locator("#provider-microsoft summary").click();
  await page.locator("#provider-microsoft .provider-api-row").first().waitFor({ timeout: 5000 });
});
check(
  (await page.locator("#provider-microsoft .provider-api-row").count()) === 6 &&
    (await page.locator("#provider-microsoft").innerText()).includes("Outlook Mail"),
  "Mobile Microsoft section expands into its 6 API dropdown",
);
const appsOverflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
check(appsOverflow <= 1, `Apps & APIs accordion has no horizontal overflow at 390px (overflow ${appsOverflow}px)`);
await page.screenshot({ path: `${EVIDENCE}/connectors-apps-390.png`, fullPage: true });
await page.getByRole("tab", { name: /Calendar/ }).click();
await page.locator("#conn-calendar").waitFor();
check(true, "Connector tabs switch to Calendar on mobile");
await visit("library", "/app/library", ".library-card");
await page.getByRole("tab", { name: /Class docs/ }).click();
await page.locator(".doc-library-list .library-card").first().waitFor();
check(true, "Library tabs switch to Class docs on mobile");
await visit("settings", "/app/settings", "#settings-profile");
await page.getByRole("tab", { name: "Look" }).click();
await page.locator(".theme-grid").waitFor();
await page.waitForTimeout(350);
const lookOverflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
check(lookOverflow <= 1, `settings Look tab has no horizontal overflow at 390px (overflow ${lookOverflow}px)`);
await page.screenshot({ path: `${EVIDENCE}/settings-look-390.png`, fullPage: true });
await visit("focus", "/app/focus", ".focus-card");
await visit("ask", "/app/ask", ".ask-card", async () => {
  await page.locator(".sample-chip").filter({ hasText: "Solve 2x + 5 = 17" }).click();
  await page.getByRole("button", { name: /Help me learn/i }).click();
  await page.locator(".answer-card .prose-mindwick").waitFor({ timeout: 10000 });
});

await page.locator(".ask-mode").filter({ hasText: "Quiz me" }).click();
await page.locator(".ask-mode.is-active").filter({ hasText: "Quiz me" }).waitFor({ timeout: 4000 });
await page.locator("#ask-question").fill("Quiz me on the water cycle");
await page.getByRole("button", { name: /Help me learn/i }).click();
await page.locator(".quiz-player").waitFor({ timeout: 10000 });
const mobileQuizText = await page.locator(".quiz-player").innerText();
check(
  mobileQuizText.includes("Question 1 of 5") && !mobileQuizText.includes("Answer key"),
  "Mobile quiz shows a clean interactive card without the answer key",
);
const quizOverflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
check(quizOverflow <= 1, `Mobile quiz has no horizontal overflow at 390px (overflow ${quizOverflow}px)`);
await page.waitForTimeout(300);
await page.screenshot({ path: `${EVIDENCE}/quiz-390.png`, fullPage: true });

// Mobile bottom-nav navigation works.
await page.goto(`${BASE}/app`, { waitUntil: "networkidle" });
await page.locator(".bottom-nav").getByRole("link", { name: "Planner" }).click();
await page.waitForURL("**/app/planner");
check(page.url().endsWith("/app/planner"), "Bottom navigation routes to Planner");

check(errors.length === 0, `No mobile page errors (${errors.join("; ")})`);
console.log("\nAll mobile checks passed.");
await browser.close();
