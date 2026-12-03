import { expect, test } from "@playwright/test";
import { argosScreenshot } from "@argos-ci/playwright";

// The homepage, then the first entries of the site's sitemap (web/app/sitemap.ts).
const PAGES = [
  ["home", "/", /^Find potential water suppliers\s*and official records\.$/],
  ["registry", "/registry", "Filter Certification Registry"],
  ["contaminants", "/contaminants", "Drinking water contaminant glossary"],
  ["pws", "/pws", "Water systems"],
  ["methodology", "/methodology", "How the water system lookup works"],
  ["about", "/about", "Closing the trust gap between water data and the people who drink it"],
];

const VIEWPORTS = [
  { width: 1440, height: 900 },
  { width: 390, height: 844 },
];

// Hidden during capture so a screenshot only changes when the design changes:
// ad slots, embeds, and anything showing today's date or live numbers.
// The last selector is the footer's copyright line (components/site/SiteFooter.tsx),
// which prints the year the site was built in.
const HIDE_CSS = `
  ins.adsbygoogle, [id^="google_ads"], [id^="div-gpt-ad"], [data-ad-slot],
  iframe, time, [data-visual-test="transparent"],
  footer div.border-t > div > span:first-child { visibility: hidden !important; }
`;

// A fixed "today", so anything date-dependent in the browser renders the same on every run.
const FIXED_NOW = new Date("2026-12-01T12:00:00-08:00");

// The entrance animations (.stagger, .animate-fade-up) keep their last frame applied
// after they end, which leaves the element on its own compositor layer for a moment.
// Dropping the finished animations (the end state equals the plain style) and waiting
// two frames makes the antialiased edges render the same on every run.
async function settle() {
  await document.fonts.ready;
  for (const animation of document.getAnimations()) animation.cancel();
  await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
}

for (const [name, path, expectedHeading] of PAGES) {
  test(`${name} (${path})`, async ({ page, baseURL }) => {
    await page.clock.setFixedTime(FIXED_NOW);
    // Only the local build is loaded: analytics, ads and other third-party requests are blocked.
    await page.route("**/*", (route) =>
      route.request().url().startsWith(baseURL) ? route.continue() : route.abort(),
    );
    const response = await page.goto(path, { waitUntil: "networkidle" });
    // An error page must never become a baseline.
    expect(response?.status(), `${path} status`).toBe(200);
    await expect(page).toHaveURL(new URL(path, baseURL).toString());
    // Preserve the initial animation settling before Argos prepares the page.
    await page.evaluate(settle);
    await argosScreenshot(page, name, {
      viewports: VIEWPORTS,
      // Disposable detection control: only the two homepage captures change; no app source changes.
      argosCSS: HIDE_CSS + (name === "home"
        ? "\nmain { outline: 8px solid #ff00ff !important; outline-offset: -8px !important; }\n"
        : ""),
      beforeScreenshot: async () => {
        await page.evaluate(settle);
        const heading = page.getByRole("heading", { level: 1 });
        await expect(heading).toHaveText(expectedHeading);
        await expect(heading).toBeVisible();

        // This hook runs after Argos sets each viewport, before either capture.
        const viewport = page.viewportSize();
        expect(viewport, `${path} viewport`).not.toBeNull();
        const scrollWidth = await page.evaluate(() =>
          Math.max(document.documentElement.scrollWidth, document.body?.scrollWidth ?? 0),
        );
        expect(scrollWidth, `${path} overflows at ${viewport.width}px`).toBeLessThanOrEqual(
          viewport.width + 1,
        );
      },
    });
  });
}
