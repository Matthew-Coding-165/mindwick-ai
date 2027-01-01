/**
 * Kokako mobile smoke + screenshot pass (390×844, talk-back sizes).
 * Requires: production server at http://localhost:3000 and a clean demo store.
 * Run: node scripts/e2e-mobile.mjs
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

// Authenticated app at mobile width.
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
  await page.waitForTimeout(300);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  check(overflow <= 1, `${name} has no page-level horizontal overflow at 390px (overflow ${overflow}px)`);
  await page.screenshot({ path: `${EVIDENCE}/${name}-390.png`, fullPage: true });
}

await visit("today", "/app", ".now-card");
check((await page.locator(".bottom-nav").innerText()).includes("Suggestions"), "Bottom navigation includes the Suggestions tab");
check((await page.locator(".bottom-nav").innerText()).includes("Humanizer"), "Bottom navigation includes the Humanizer tab");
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
await visit("connectors", "/app/connectors", "#conn-gmail");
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
  await page.getByRole("button", { name: "Solve 2x + 5 = 17" }).click();
  await page.getByRole("button", { name: /Help me learn/i }).click();
  await page.locator(".answer-card .prose-kokako").waitFor({ timeout: 10000 });
});

// Mobile bottom-nav navigation works.
await page.goto(`${BASE}/app`, { waitUntil: "networkidle" });
await page.locator(".bottom-nav").getByRole("link", { name: "Planner" }).click();
await page.waitForURL("**/app/planner");
check(page.url().endsWith("/app/planner"), "Bottom navigation routes to Planner");

check(errors.length === 0, `No mobile page errors (${errors.join("; ")})`);
console.log("\nAll mobile checks passed.");
await browser.close();
