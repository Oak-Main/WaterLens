import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { readFileSync } from "node:fs";
import { createServer } from "node:net";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

function checkFilterLinks(html, path) {
  const hardware = html.match(/<section\b[^>]*\bid="(?:hardware|filters)"[^>]*>[\s\S]*?<\/section>/i)?.[0];
  assert.ok(hardware, path + ": missing hardware section");
  // The former redirect host affil.waterqualitylens.com did not resolve in checks on 2026-11-08; no link
  // anywhere on the page may use it (filter buttons and the Tap Score lab-test buttons alike).
  assert.doesNotMatch(html, /affil\.waterqualitylens\.com/i, path + ": link to the redirect host that did not resolve (2026-11-08)");
  assert.doesNotMatch(hardware, /\[\[COPY:/i, path + ": editorial placeholder");
  const links = [...hardware.matchAll(/<a\b[^>]*\baria-label="View at [^"]*\(opens in a new tab\)"[^>]*>/gi)];
  if (!links.length) {
    assert.match(hardware, /Certification pending verification/);
    assert.doesNotMatch(hardware, /Verified Partner|affiliate placement|rel="sponsored"|data-offer|>Verified</i);
    return;
  }
  // No paid destination is configured (lib/offers.ts), so the notice and every link say unpaid.
  assert.match(hardware.slice(0, links[0].index), /<p\b[^>]*role="note"[^>]*>[^<]*earns no commission[^<]*<\/p>/i,
    path + ": missing unpaid-link notice before the first filter link");
  assert.doesNotMatch(hardware, /may earn a commission/i, path + ": commission wording with no paid destination");
  assert.doesNotMatch(hardware, />\s*Affiliate\s*</, path + ": Affiliate badge on unpaid links");
  assert.doesNotMatch(hardware, /Verified\s+Partner|affiliate placement|commercial placement/i, path + ": paid-placement wording on unpaid links");
  for (const [tag] of links) {
    assert.match(tag, /\bhref="https:\/\/[^"]+"/i, path + ": filter link must be https");
    assert.doesNotMatch(tag, /\brel="[^"]*\bsponsored\b/i, path + ": unpaid link marked sponsored");
    assert.match(tag, /\brel="[^"]*\bnoopener\b[^"]*"/i, path + ": missing noopener");
    assert.match(tag, /\btarget="_blank"/i, path + ": filter link should open a new tab");
  }
}

// Exercise the production server, including Next's slash normalization and
// query handling. Run `npm run build` first; no external services are contacted.
const webRoot = fileURLToPath(new URL("../", import.meta.url));
const reservation = createServer().listen(0, "127.0.0.1");
await once(reservation, "listening");
const port = reservation.address().port;
await new Promise((resolve) => reservation.close(resolve));
const origin = `http://127.0.0.1:${port}`;
const canonicalOrigin = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://www.taptoglass.com").replace(/\/$/, "");
const offlineFetch = new URL("./fixtures/offline-fetch.mjs", import.meta.url);
const server = spawn(process.execPath, ["--import", offlineFetch.href, "node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", String(port)], {
  cwd: webRoot,
  env: { ...process.env, NEXT_TELEMETRY_DISABLED: "1" },
  stdio: ["ignore", "pipe", "pipe"],
});
let output = "";
server.stdout.on("data", (chunk) => { output += chunk; });
server.stderr.on("data", (chunk) => { output += chunk; });
let startupError;
server.on("error", (error) => { startupError = error; });

try {
  let ready = false;
  for (let attempt = 0; attempt < 100; attempt++) {
    if (startupError) throw startupError;
    if (server.exitCode !== null) throw new Error(`Next exited before readiness: ${output}`);
    try { ready = (await fetch(origin, { signal: AbortSignal.timeout(1500) })).ok; } catch {}
    if (ready) break;
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  assert.ok(ready, `Production server failed to become ready: ${output}`);

  for (const path of ["/check", "/check/", "/check?source=qa&value=a%2Fb&value=two", "/check/?source=qa"]) {
    const original = new URL(path, origin);
    let target = original;
    let compatibilityRedirect = false;
    for (let hop = 0; hop < 4; hop++) {
      const response = await fetch(target, { redirect: "manual", signal: AbortSignal.timeout(10000) });
      assert.ok([307, 308].includes(response.status), `${path}: expected a redirect, got ${response.status}`);
      assert.ok(response.headers.get("location"), `${path}: missing Location`);
      target = new URL(response.headers.get("location"), target);
      assert.equal(target.origin, origin, `${path}: redirect left this site`);
      assert.deepEqual([...target.searchParams], [...original.searchParams], `${path}: query values changed`);
      if (target.pathname === "/") {
        assert.equal(response.status, 307, `${path}: compatibility redirect should remain temporary`);
        assert.equal(target.hash, "#lookup");
        compatibilityRedirect = true;
        break;
      }
    }
    assert.ok(compatibilityRedirect, `${path}: did not reach the lookup anchor`);
    const landing = await fetch(target, { signal: AbortSignal.timeout(10000) });
    assert.equal(landing.status, 200);
    const html = await landing.text();
    assert.match(html, /id="lookup"/);
    assert.match(html, /aria-label="Water system ZIP lookup"/);
    console.log(`PASS ${path} -> ${target.pathname}${target.search}${target.hash}`);
  }
  const missing = await fetch(`${origin}/check-missing-route`, { redirect: "manual", signal: AbortSignal.timeout(10000) });
  assert.equal(missing.status, 404, "Unrelated unknown paths must remain 404");
  console.log("PASS unrelated unknown route remains 404");

  const forbidden = /NJ-2026-004[45]|MI-2026-0012|Clear Springs Water District|July 1, 2026|2026-07-01|SDWIS_LCR|\bNo reported (?:contaminant|exceedance)|All reported values within federal limits/i;
  const reports = new Map([
    ["07102", "NJ0714001"],
    ["48503", "MI0002310"],
  ]);

  async function getHtml(path, expectedStatus = 200, cookie = "") {
    const response = await fetch(origin + path, {
      // Streamed reports use the crawler response so raw HTML includes metadata.
      headers: path.startsWith("/results") ? { "User-Agent": "Twitterbot/1.0", Cookie: cookie } : {},
      redirect: "manual",
      signal: AbortSignal.timeout(10000),
    });
    assert.equal(response.status, expectedStatus, path);
    const html = await response.text();
    assert.doesNotMatch(html, forbidden, path);
    return { html, response };
  }

  for (const [pwsid, name, official] of [
    ["NJ0714001", "Newark Water Department", "water.newarknj.gov/waterquality"],
    ["MI0002310", "City of Flint", "michigan.gov/egle/"],
  ]) {
    const path = "/pws/" + pwsid;
    const { html } = await getHtml(path);
    assert.ok(html.includes(name), path);
    assert.ok(html.includes(official), path);
    assert.match(html, /Verified water quality records unavailable/);
    assert.match(html, /name="robots" content="noindex, follow"/);
    assert.ok(html.includes(`rel="canonical" href="${canonicalOrigin}${path}"`), path);
    assert.doesNotMatch(html, /Above federal limit|Active violations|sampling-chart|Filters certified for these contaminants|Data as of/i, path);
  }

  for (const pwsid of ["MI0002360", "TX0610001"]) {
    const { html } = await getHtml("/pws/" + pwsid, 404);
    assert.match(html, /name="robots" content="noindex/);
  }

  const { html: directory } = await getHtml("/pws");
  assert.match(directory, /2 water systems/);
  assert.match(directory, /Verified records unavailable/);
  // A visitor arriving directly needs a supplier check before choosing a system.
  const directoryMain = directory.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i)?.[1];
  assert.ok(directoryMain, "Directory guidance must be in the server-rendered main content");
  assert.match(directoryMain, /mailing city and ZIP code can point to several water suppliers/i);
  assert.match(directoryMain, /building manager/i);
  assert.match(directoryMain, /public water system ID/i);
  assert.match(directoryMain, /reporting year/i);
  assert.ok(directoryMain.includes('href="https://www.epa.gov/ccr/ccr-information-consumers"'));
  assert.ok(directoryMain.includes('href="https://www.cdc.gov/drinking-water/about/how-to-read-drinking-water-quality-reports.html"'));
  assert.doesNotMatch(directory, /MI0002360|TX0610001|above the federal limit|reported contaminant/i);
  const { html: sitemap } = await getHtml("/sitemap.xml");
  assert.doesNotMatch(sitemap, /<loc>[^<]*\/pws\/[^<]+<\/loc>/);
  const directoryEntry = [...sitemap.matchAll(/<url>[\s\S]*?<\/url>/g)].find(
    ([entry]) => entry.includes(`<loc>${canonicalOrigin}/pws</loc>`),
  );
  assert.ok(directoryEntry);
  assert.doesNotMatch(directoryEntry[0], /<lastmod>/i);

  const { html: home } = await getHtml("/");
  assert.match(home, /Verified records unavailable/);
  assert.match(home, /The lookup uses your ZIP code, which can have several suppliers/);
  assert.doesNotMatch(home, /MI0002360|180% of MCL|27 µg\/L|data.*weekly refresh/i);
  assert.doesNotMatch(home, /TEMM service boundaries|address-level tap water quality intelligence|location precision|grade each address match|address-mapping confidence|3-tier|ZIP 48503|illustrative service area|wql-mains|wql-ping/i);
  const { html: methodology } = await getHtml("/methodology");
  assert.doesNotMatch(methodology, /Point-in-polygon resolution|TEMM service boundaries/i);

  for (const code of ["PB90", "CU90"]) {
    const path = "/contaminants/" + code;
    const { html } = await getHtml(path);
    assert.match(html, /<title>[^<]*Action Level/i);
    assert.match(html, /Action level \(90th percentile\)/i);
    assert.match(html, /90th-percentile tap monitoring result can trigger requirements/);
    assert.match(html, /epa\.gov\/dwreginfo\/lead-and-copper-rule/);
    assert.doesNotMatch(html, /Legal MCL|enforceable limit|Systems reporting|NJ0714001|MI0002310|15 µg\/L/i);
    checkFilterLinks(html, path);
  }
  const { html: contaminantDirectory } = await getHtml("/contaminants");
  assert.match(contaminantDirectory, /Action level — Lead and Copper Rule/);
  const { html: contaminantControl } = await getHtml("/contaminants/1005");
  assert.match(contaminantControl, /Legal MCL/);

  const { html: registry } = await getHtml("/registry");
  assert.match(registry, /CF-AFFINITY/);
  assert.match(registry, /Certification pending verification/);
  for (const html of [home, registry, methodology, contaminantDirectory]) {
    assert.doesNotMatch(html, /audited quarterly|independently verified to reduce|certified hardware only|results\?address=|Verified Partner|"@type":"Product"/i);
  }
  for (const [code, markers] of [
    ["CR6", ["California MCL", "10 µg/L", "0.02 µg/L", "California PHG", "October 1, 2026", "October 1, 2027", "October 1, 2028"]],
    ["1020", ["Federal MCL", "100 µg/L", "all forms of chromium"]],
    ["3100", ["Treatment technique", "Check utility findings", "141.859"]],
    ["3014", ["Based on routine and repeat testing", "is zero", "141.63"]],
    ["PB90", ["15 parts per billion", "10 ppb beginning November 1, 2027", "90th-percentile", "Class I particulate"]],
  ]) {
    const path = "/contaminants/" + code;
    const { html } = await getHtml(path);
    for (const marker of markers) assert.ok(html.includes(marker), path + " missing " + marker);
    assert.match(html, /Compliance status unavailable/);
    assert.doesNotMatch(html, /independently verified to reduce|&amp; Certified Filters|automatically exceeds/i);
    if (["3014", "3100"].includes(code)) assert.doesNotMatch(html, /Legal MCL|0 MPN/i);
    if (code === "3100") assert.doesNotMatch(html, /Health goal \(MCLG\)/i);
    checkFilterLinks(html, path);
  }
  const detailLinks = new Set([...contaminantDirectory.matchAll(/href="(\/contaminants\/[A-Z0-9]+)"/g)].map(m => m[1]));
  assert.ok(detailLinks.size >= 27);
  for (const path of detailLinks) {
    const { html } = await getHtml(path);
    checkFilterLinks(html, path);
    assert.doesNotMatch(html, /independently verified to reduce|&amp; Certified Filters|verified health claims|[?&]address=|[>"]Verified Partner/i);
    assert.ok(html.includes('rel="canonical" href="' + canonicalOrigin + path + '"'), path);
  }
  console.log("PASS regulatory labels and unconfirmed filter claims on " + detailLinks.size + " detail routes");

  // Old contaminant addresses: every one recorded in the September sitemap must reach its page in one
  // permanent hop, and each page named must be about the same substance.
  const oldSitemap = readFileSync(new URL("../../sitemap.xml", import.meta.url), "utf8");
  const oldSlugs = [...oldSitemap.matchAll(/\/contaminants\/([^<]+)<\/loc>/g)].map(m => m[1]);
  assert.equal(oldSlugs.length, 27);
  const slugify = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const reached = new Set();
  for (const slug of oldSlugs) {
    const path = "/contaminants/" + slug;
    const response = await fetch(origin + path + "?source=qa", { redirect: "manual", signal: AbortSignal.timeout(10000) });
    assert.equal(response.status, 301, path);
    const target = new URL(response.headers.get("location"), origin);
    assert.equal(target.search, "?source=qa", path + ": query changed");
    assert.ok(detailLinks.has(target.pathname), path + " -> " + target.pathname + " is not a live page");
    const { html } = await getHtml(target.pathname); // 200, so the uppercase page does not redirect to itself
    const name = html.match(/<h1\b[^>]*>([^<]+)<\/h1>/)?.[1];
    assert.equal(slugify(name ?? ""), slug, path + " -> " + target.pathname + " is about " + name);
    reached.add(target.pathname);
  }
  assert.equal(reached.size, 27, "two old addresses share a page");
  await getHtml("/contaminants/not-a-contaminant", 404);
  console.log("PASS " + reached.size + " old contaminant addresses redirect once to the matching page");
  const { html: shortHtml, response: shortResponse } = await getHtml("/results");
  assert.match(shortHtml, /<title>[^<]*Water report/);
  assert.match(shortHtml, /Enter your ZIP code/);
  assert.match(shortHtml, /name="robots" content="noindex, nofollow"/);
  assert.equal(shortResponse.headers.get("x-robots-tag"), "noindex, nofollow");
  assert.match(shortResponse.headers.get("cache-control") ?? "", /no-store/);
  assert.equal(shortResponse.headers.get("referrer-policy"), "no-referrer");
  const legacy = await fetch(origin + "/results?address=SyntheticStreet", {
    headers: { "User-Agent": "Twitterbot/1.0" }, redirect: "manual",
  });
  assert.equal(legacy.status, 307);
  // NextURL canonicalizes a numeric loopback host to localhost in middleware.
  // Require the same local server, a clean path, no query and no fragment.
  const target = new URL(legacy.headers.get("location"), origin);
  assert.ok([origin + "/results", "http://localhost:" + port + "/results"].includes(target.href), target.href);
  assert.equal((await fetch(origin + "/api/lookup?address=SyntheticStreet")).status, 422);

  function checkCandidateHtml(html, pwsid) {
    assert.ok(html.includes(pwsid));
    assert.match(html, /Verified water quality records unavailable/);
    assert.match(html, /ZIP registry candidate/);
    assert.match(html, /EPA ECHO ZIP registry/);
    assert.doesNotMatch(html, forbidden);
    assert.doesNotMatch(html, /Utility data as of|Open health violations|% confidence|filters certified for your|supplying water system/i);
  }

  function checkUnavailablePayload(report) {
    for (const field of ["detected_contaminants", "history", "active_violations", "recommended_filters"]) {
      assert.deepEqual(report[field], [], field);
    }
    assert.equal(report.service_boundary, null);
    assert.equal(report.data_freshness.sdwis_fetched_at, null);
    assert.equal(report.match.confidence, 0);
    assert.match(report.disclaimers[0], /Verified measurements and violation records are unavailable/);
    assert.doesNotMatch(JSON.stringify(report), forbidden);
  }

  async function getReport(zip) {
    const response = await fetch(origin + "/api/report", {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ zip }),
    });
    assert.equal(response.status, 204);
    const cookie = response.headers.get("set-cookie");
    assert.match(cookie, /Path=\/results/i);
    assert.match(cookie, /HttpOnly/i);
    assert.match(cookie, /Max-Age=300/i);
    const result = await getHtml("/results", 200, cookie.split(";")[0]);
    assert.match(result.response.headers.get("cache-control") ?? "", /no-store/);
    assert.doesNotMatch(result.html, /<title>[^<]*\d{5}|[?&]address=/i);
    return result;
  }

  for (const [address, pwsid] of reports) {
    const { html } = await getReport(address);
    checkCandidateHtml(html, pwsid);
    if (address === "07102") assert.match(html, /NJ0000001/);
    for (const method of ["GET", "POST"]) {
      const response = method === "GET"
        ? await fetch(origin + "/api/lookup?" + new URLSearchParams({ address }))
        : await fetch(origin + "/api/lookup", {
          method,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ address }),
        });
      assert.equal(response.status, 200);
      const report = await response.json();
      assert.equal(report.utility.pwsid, pwsid);
      assert.equal(report.meta.resolution, "ZIP_REGISTRY");
      assert.equal(report.meta.registry_status, "candidates");
      assert.equal(report.multi_system_warning, pwsid === "NJ0714001");
      assert.equal(report.multi_system_count, pwsid === "NJ0714001" ? 2 : 1);
      checkUnavailablePayload(report);
    }
  }

  const pagedResponse = await fetch(origin + "/api/lookup?address=00005");
  assert.equal(pagedResponse.status, 200);
  const pagedReport = await pagedResponse.json();
  assert.equal(pagedReport.utility?.pwsid, "NJ0000006", "the larger valid candidate is on page two");
  assert.equal(pagedReport.meta.registry_status, "candidates");
  assert.equal(pagedReport.multi_system_count, 2);
  assert.equal(pagedReport.multi_system_warning, true);
  checkUnavailablePayload(pagedReport);
  const { html: pagedHtml } = await getReport("00005");
  checkCandidateHtml(pagedHtml, "NJ0000006");
  assert.match(pagedHtml, /The ZIP registry returned multiple potential systems/);

  // Empty, mismatched, capped and failed provider responses never present a
  // confirmed address match, violation count, or clean-water verdict.
  for (const [address, pwsid, status, count] of [
    ["QA FIXTURE 00003", null, "no_candidates", 0],
    ["QA FIXTURE 00001", null, "unverified", null],
    ["QA FIXTURE 00002", null, "unverified", null],
    ["QA FIXTURE 00004", null, "unverified", null],
    ["QA FIXTURE 00006", null, "unavailable", null],
    ["QA FIXTURE 00007", null, "unverified", null],
    ["QA FIXTURE 00008", null, "unverified", null],
    ["QA FIXTURE 78701", null, "unavailable", null],
    ["NEWARK QA WITH NO ZIP", null, "not_queried", null],
    ["07102 QA STREET WITHOUT ZIP", null, "not_queried", null],
    ["48503 QA STREET 07102-1234", "NJ0714001", "candidates", 2],
  ]) {
    const response = await fetch(origin + "/api/lookup", {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ address }),
    });
    assert.match(response.headers.get("cache-control") ?? "", /no-store/);
    assert.equal(response.status, 200);
    const report = await response.json();
    assert.equal(report.match.pwsid, pwsid);
    assert.equal(report.meta.registry_status, status);
    assert.equal(report.multi_system_count, count);
    checkUnavailablePayload(report);
    assert.doesNotMatch(JSON.stringify(report), /QA FIXTURE|QA STREET/);
    const zip = address.match(/(?:^|[\s,])(\d{5})(?:-\d{4})?$/)?.[1];
    if (!zip) { assert.equal(status, "not_queried"); continue; }
    const { html } = await getReport(zip);
    if (pwsid) checkCandidateHtml(html, pwsid);
    else assert.match(html, /We couldn(?:'|&#x27;)t confirm your water system/);
    if (status === "unverified") assert.match(html, /EPA ZIP coverage for this lookup is unverified/);
    if (status === "unavailable") assert.match(html, /EPA ZIP coverage is temporarily unavailable/);
  }
  console.log("PASS public records, directory, reference thresholds, sitemap, and offline lookups");

  // Exercise the actual form, including the request body and final hydrated document.
  if (process.env.CHROME_BIN) {
    const browser = await chromium.launch(process.env.CHROME_BIN === "google-chrome"
      ? { channel: "chrome", headless: true }
      : { executablePath: process.env.CHROME_BIN, headless: true });
    try {
      for (const [zip, pwsid] of reports) {
        const page = await browser.newPage({ viewport: { width: zip === "07102" ? 390 : 1440, height: 900 } });
        const seen = [];
        const posts = [];
        await page.route("**/*", route => {
          const req = route.request();
          seen.push([req.url(), req.headers().referer, req.postData()]);
          if (req.url() === origin + "/api/report") posts.push(req.postData());
          return new URL(req.url()).origin === origin ? route.continue() : route.abort();
        });
        await page.goto(origin, { waitUntil: "networkidle" });
        const input = page.locator('input[autocomplete="postal-code"]').first();
        await input.fill("123 SyntheticStreet, QA " + zip);
        await input.press("Enter");
        await page.waitForURL(origin + "/results", { waitUntil: "networkidle", timeout: 15000 });
        checkCandidateHtml(await page.content(), pwsid);
        assert.deepEqual(posts, [JSON.stringify({ zip })]);
        assert.doesNotMatch(JSON.stringify(seen) + await page.title() + output, /SyntheticStreet, QA|123(?:%20|\+| )SyntheticStreet/i);
        assert.doesNotMatch(await page.title(), /\d{5}/);
        assert.equal(await page.locator('script[src*="googletagmanager"]').count(), 0);
        assert.equal(await page.evaluate(() => document.cookie.includes("water-zip")), false);
        await page.close();
      }
      console.log("PASS private ZIP lookup and hydrated Newark and Flint results in Chrome");
    } finally {
      await browser.close();
    }
  }
} finally {
  if (server.pid && server.exitCode === null) {
    const stopped = once(server, "exit");
    server.kill();
    await stopped;
  }
  assert.doesNotMatch(output, /Unexpected offline ECHO request:/, output);
}
