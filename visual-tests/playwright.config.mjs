import { defineConfig, devices } from "@playwright/test";
import { createArgosReporterOptions } from "@argos-ci/playwright/reporter";

// Not 4173 (the usual preview port): a local run reuses whatever already answers on the port.
const PORT = 4731;

export default defineConfig({
  testDir: "./tests",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  // Startup runs are deliberate; a failed run must be diagnosed before retrying.
  retries: 0,
  reporter: [
    process.env.CI ? ["dot"] : ["list"],
    [
      "@argos-ci/playwright/reporter",
      // Both gates must be explicit; CI alone never spends the screenshot quota.
      createArgosReporterOptions({
        uploadToArgos: process.env.CI === "true" && process.env.ARGOS_UPLOAD === "true",
      }),
    ],
  ],
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    trace: "off",
    screenshot: "off", // No extra Argos failure screenshots outside the twelve-image budget.
    locale: "en-US",
    timezoneId: "America/Los_Angeles",
    colorScheme: "light",
    // components/Reveal.tsx keeps blocks below the fold transparent until they are
    // scrolled into view. With reduced motion it renders them in their final state,
    // so a full-page screenshot shows the whole page.
    contextOptions: { reducedMotion: "reduce" },
    // Argos's recommended flags for stable text rendering.
    launchOptions: { args: ["--disable-lcd-text", "--font-render-hinting=none"] },
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  // Serves the production build of the Next.js app in ../web (run `npm run build` there first).
  // The preload is the one the repo's own smoke test uses (web/scripts/check-lookup-route.mjs):
  // it stops the server from contacting the Census geocoder and EPA ECHO.
  webServer: {
    command: `node --import ./scripts/fixtures/offline-fetch.mjs node_modules/next/dist/bin/next start -H 127.0.0.1 -p ${PORT}`,
    cwd: "../web",
    url: `http://127.0.0.1:${PORT}/`,
    env: { NEXT_TELEMETRY_DISABLED: "1" },
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
});
