import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { createServer } from "node:net";
import { once } from "node:events";
import path from "node:path";
import { fileURLToPath } from "node:url";

const webRoot = fileURLToPath(new URL("../", import.meta.url));
const require = createRequire(path.join(webRoot, "package.json"));
const { chromium } = require("playwright");
const axePath = require.resolve("axe-core/axe.min.js");
const nextBin = require.resolve("next/dist/bin/next");

const RESULT_HEADINGS = new Map([
  ["/results", "Enter your ZIP code to find possible suppliers"],
  ["/results?zip=82001", "Cheyenne Board of Public Utilities"],
  ["/results?zip=00003", "00003"],
  ["/results?zip=96729", "Hoolehua"],
]);
const MISSING_ROUTE = "/check-missing-route";

// Selected from the rendered internal-link crawl documented in the D1 evidence:
// home plus the five most-linked non-home pages (ties broken by link occurrences).
const ROUTES = ["/", "/standards/nsf-42-vs-53-vs-58-vs-372", "/methodology", "/contaminants", "/registry", "/about", "/pws", "/contaminants/CR6", "/contaminants/3014", "/contaminants/3100", "/contaminants/PB90", "/contaminants/1020",
  "/pws/NJ0714001", "/pws/MI0002360", "/contaminants/PFOA", ...RESULT_HEADINGS.keys(),
  "/pws/state/ohio", "/pws/search?q=dayton", "/pws/search?q=zzzz", "/pws/OH5703512", MISSING_ROUTE];
const STATES = [
  { name: "desktop-light", viewport: { width: 1440, height: 900 }, theme: "light" },
  { name: "mobile-light", viewport: { width: 390, height: 844 }, theme: "light" },
  { name: "desktop-dark", viewport: { width: 1440, height: 900 }, theme: "dark" },
  { name: "mobile-dark", viewport: { width: 390, height: 844 }, theme: "dark" },
];
const HOST = "127.0.0.1";
const outputDir = process.env.A11Y_OUTPUT_DIR
  ? path.resolve(webRoot, process.env.A11Y_OUTPUT_DIR)
  : null;

function freePort() {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.once("error", reject);
    server.listen(0, HOST, () => {
      const { port } = server.address();
      server.close(() => resolve(port));
    });
  });
}

async function waitForServer(origin, child) {
  const deadline = Date.now() + 30_000;
  while (Date.now() < deadline) {
    if (child.exitCode !== null) throw new Error(`Next.js exited before readiness (code ${child.exitCode})`);
    try {
      const response = await fetch(origin, { signal: AbortSignal.timeout(1500) });
      if (response.ok) return;
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  throw new Error(`Next.js did not become ready on ${origin}`);
}

async function stopServer(child) {
  if (!child || child.exitCode !== null) return;
  child.kill();
  for (let i = 0; i < 50 && child.exitCode === null; i++) {
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  if (child.exitCode === null) {
    if (process.platform === "win32") {
      spawnSync("taskkill", ["/pid", String(child.pid), "/T", "/F"], { stdio: "ignore" });
    } else {
      child.kill("SIGKILL");
    }
  }
}

function chromeLaunchOptions() {
  const configured = process.env.CHROME_BIN || process.env.CHROME_PATH;
  const windowsChrome = "C:/Program Files/Google/Chrome/Application/chrome.exe";
  const executablePath = configured || (process.platform === "win32" && existsSync(windowsChrome) ? windowsChrome : null);
  if (executablePath) return { headless: true, executablePath };
  return { headless: true, channel: "chrome" };
}

let server = null;
let browser = null;
let failed = false;
const summary = { generatedAt: new Date().toISOString(), routes: ROUTES, states: STATES, results: [] };

try {
  let origin = process.env.A11Y_BASE_URL?.replace(/\/$/, "") || null;
  if (!origin) {
    if (!existsSync(path.join(webRoot, ".next", "BUILD_ID"))) {
      throw new Error("No production build found. Run `npm run build` first, or set A11Y_BASE_URL.");
    }
    const port = await freePort();
    origin = `http://${HOST}:${port}`;
    server = spawn(process.execPath, [nextBin, "start", "-H", HOST, "-p", String(port)], {
      cwd: webRoot,
      env: { ...process.env, NODE_ENV: "production", NEXT_TELEMETRY_DISABLED: "1" },
      stdio: ["ignore", "pipe", "pipe"],
    });
    let serverOutput = "";
    server.stdout.on("data", (chunk) => { serverOutput += chunk; });
    server.stderr.on("data", (chunk) => { serverOutput += chunk; });
    server.on("error", (error) => { serverOutput += String(error); });
    try {
      await waitForServer(origin, server);
    } catch (error) {
      throw new Error(`${error.message}\n${serverOutput}`);
    }
    console.log(`Next.js production server ready on ${origin}`);
  } else {
    console.log(`Auditing existing server ${origin}`);
  }

  if (outputDir) await mkdir(outputDir, { recursive: true });
  browser = await chromium.launch(chromeLaunchOptions());

  // Each state has its own browser context, so they can run side by side.
  await Promise.all(STATES.map(async (state) => {
    const context = await browser.newContext({ viewport: state.viewport, reducedMotion: "reduce" });
    await context.addInitScript((theme) => localStorage.setItem("wql-theme", theme), state.theme);
    await context.route("**/*", (route) => {
      return new URL(route.request().url()).origin === origin ? route.continue() : route.abort();
    });
    const page = await context.newPage();

    for (const route of ROUTES) {
      const url = new URL(route, origin).href;
      if (route === "/results?zip=96729") {
        // A still-valid cookie for Cheyenne must never supply an explicit Hoolehua report.
        await context.addCookies([{
          name: "water-zip", value: "82001", domain: new URL(origin).hostname, path: "/results",
          httpOnly: true, secure: url.startsWith("https:"), sameSite: "Lax",
        }]);
      }
      const response = await page.goto(url, { waitUntil: "domcontentloaded", timeout: 30_000 });
      assert.equal(response?.status(), route === MISSING_ROUTE ? 404 : 200, route);
      const heading = RESULT_HEADINGS.get(route);
      if (heading) {
        await page.getByRole("heading", { level: 1, name: heading, exact: true }).waitFor();
        const report = await page.locator("main").innerText();
        if (route === "/results?zip=96729") {
          assert.match(report, /HI0000230/);
          assert.match(report, /matched it using information published by the supplier or its state/);
          assert.doesNotMatch(report, /82001|Cheyenne Board of Public Utilities|WY5600011/);
          await context.clearCookies({ name: "water-zip" });
        } else if (route === "/results" || route === "/results?zip=00003") {
          assert.doesNotMatch(report, /Possible supplier for ZIP code|EPA records for/i);
        }
      }
      await page.evaluate(() => document.fonts?.ready);
      await page.waitForTimeout(250);
      await page.addScriptTag({ path: axePath });
      const results = await page.evaluate(async () => window.axe.run(document));
      const entry = {
        route,
        state: state.name,
        viewport: state.viewport,
        theme: state.theme,
        violationCount: results.violations.length,
        violations: results.violations,
      };
      summary.results.push(entry);
      if (outputDir) {
        const filename = path.join(outputDir, state.name, `${route === "/" ? "home" : route.slice(1).replace(/[^a-zA-Z0-9]+/g, "-")}.json`);
        await mkdir(path.dirname(filename), { recursive: true });
        await writeFile(filename, JSON.stringify({ generatedAt: new Date().toISOString(), url, ...entry, results }, null, 2) + "\n");
      }

      if (results.violations.length === 0) {
        console.log(`PASS ${state.name} ${route}`);
      } else {
        failed = true;
        console.error(`FAIL ${state.name} ${route}: ${results.violations.length} axe violation(s)`);
        for (const violation of results.violations) {
          console.error(`  ${violation.id} [${violation.impact}] ${violation.help}`);
          for (const node of violation.nodes) {
            console.error(`    ${JSON.stringify(node.target)} ${node.failureSummary?.replace(/\n/g, " ")}`);
          }
        }
      }
    }
    await context.close();
  }));

  if (outputDir) {
    await writeFile(path.join(outputDir, "summary.json"), JSON.stringify(summary, null, 2) + "\n");
    console.log(`Complete axe results saved under ${outputDir}`);
  }
  console.log(`Axe checked ${ROUTES.length} routes in ${STATES.length} viewport/theme states.`);
  process.exitCode = failed ? 1 : 0;
} finally {
  if (browser) await browser.close();
  await stopServer(server);
}
