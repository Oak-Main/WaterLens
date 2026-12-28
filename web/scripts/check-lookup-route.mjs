import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { readFileSync } from "node:fs";
import { createServer } from "node:net";
import { fileURLToPath } from "node:url";
import { gunzipSync } from "node:zlib";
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

// Read the committed EPA files here too, so each page is compared with its source record.
const dataset = new URL("../data/epa/", import.meta.url);
const readGzip = (name) => JSON.parse(gunzipSync(readFileSync(new URL(name, dataset))).toString("utf8"));
const summary = JSON.parse(readFileSync(new URL("summary.json", dataset), "utf8"));
const zipIndex = readGzip("zips.json.gz");
const directoryRows = readGzip("directory.json.gz");
function epaRecord(pwsid) {
  let shard = 2166136261;
  for (const character of pwsid) shard = Math.imul(shard ^ character.charCodeAt(0), 16777619) >>> 0;
  return readGzip(`systems/${String(shard % 256).padStart(3, "0")}.json.gz`)[pwsid];
}
// The same lookup, keeping each file in memory for checks that read every system.
const loaded = new Map();
function epaRecordFast(pwsid) {
  if (!loaded.size) for (let i = 0; i < 256; i++) for (const s of Object.values(readGzip(`systems/${String(i).padStart(3, "0")}.json.gz`))) loaded.set(s.id, s);
  return loaded.get(pwsid);
}
const ppb = (value) => `${Number((value * 1000).toPrecision(3)).toLocaleString("en-US")} ppb`;
const plain = (html) => html.replace(/<!-- -->/g, "").replace(/&#x27;/g, "'").replace(/&amp;/g, "&");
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
  const missingHtml = await missing.text();
  assert.match(missingHtml, /name="robots" content="noindex(?:, follow)?"/);
  assert.equal(summary.counts.systems, directoryRows.length);
  assert.equal(summary.counts.zips, Object.keys(zipIndex).length);
  const directoryCount = summary.counts.systems.toLocaleString("en-US");
  assert.match(plain(missingHtml), new RegExp(`>${directoryCount}</span>\\s*<span[^>]*>active community water systems</span>`));
  console.log(`PASS noindex 404 uses the EPA directory total (${directoryCount} active community water systems)`);

  const forbidden = /NJ-2026-004[45]|MI-2026-0012|Clear Springs Water District|July 1, 2026|SDWIS_LCR|\bNo reported (?:contaminant|exceedance)|All reported values within federal limits/i;
  const reports = new Map([
    ["07102", "NJ0714001"],
    ["48503", "MI0002310"],
    // EPA's map draws a 1,000-person rural district over most of this city.
    ["74601", "OK1021202"],
    // Systems reported this ZIP code to EPA that its map does not show there.
    ["80401", "CO0130040"],
    // Checked by hand: neither system reported its ZIP code to EPA.
    ["72043", "AR0000269"],
    ["96729", "HI0000230"],
  ]);
  assert.ok(epaRecord("OK3003602").overmapped);
  assert.ok(zipIndex["74604"].some(([id, residents]) => id === "OK1021202" && residents === null), "74604 lists its city supplier");
  assert.ok(zipIndex["80401"].some(([, residents]) => residents === null), "80401 lists self-reported suppliers");
  assert.deepEqual(["55554", "58564", "72043", "96729"].map((zip) => zipIndex[zip]), [
    [["MN1100019", null]], [["ND4501434", null]], [["AR0000269", null, true], ["AR0000264", null]], [["HI0000230", null, true]],
  ], "ZIP codes checked by hand");
  assert.ok(!Object.entries(zipIndex).some(([zip, items]) => !zip.startsWith("96") && items.some(([id]) => id.startsWith("HI"))), "a Hawaii system is listed outside Hawaii");

  async function getHtml(path, expectedStatus = 200, cookie = "") {
    // Streamed reports use the crawler response so raw HTML includes metadata.
    const headers = path.startsWith("/results") ? { "User-Agent": "Twitterbot/1.0" } : {};
    if (cookie) headers.Cookie = cookie;
    const response = await fetch(origin + path, {
      headers,
      redirect: "manual",
      signal: AbortSignal.timeout(10000),
    });
    assert.equal(response.status, expectedStatus, path);
    const html = await response.text();
    assert.doesNotMatch(html, forbidden, path);
    return { html, response };
  }

  // The records on a page must match the committed EPA files, whatever the system.
  function checkRecords(source, pwsid) {
    const html = plain(source);
    const system = epaRecord(pwsid);
    assert.ok(system, pwsid + " is missing from data/epa");
    assert.ok(html.includes(pwsid), pwsid);
    assert.ok(html.includes(system.population.toLocaleString("en-US")), pwsid + ": people served");
    assert.ok(html.includes("sdwis.epa.gov/ords/sfdw_pub"), pwsid + ": EPA record link");
    if (system.lead) assert.ok(html.includes(ppb(system.lead[0][2])), pwsid + ": latest lead result");
    else assert.match(html, /no lead result for this system/);
    if (!system.copper) assert.match(html, /no copper result for this system/);
    if (system.health) assert.ok(html.includes(`>${system.health.total}<`), pwsid + ": violation count");
    else assert.match(html, /list no health-based violations since/);
    for (const [name, , detections, highest] of system.pfas?.rows ?? []) {
      if (detections && name !== "lithium") assert.ok(html.includes(`${highest} ng/L`), pwsid + ": " + name);
    }
    if (system.pfas) assert.match(html, /These results are not compliance findings/);
    else assert.match(html, /PFAS survey has no results for this system/);
    const visible = html.replace(/<script\b[\s\S]*?<\/script\b[^>]*>/gi, " ").replace(/<[^>]+>/g, " ");
    assert.doesNotMatch(visible, /Verified (?:water quality )?records unavailable|undefined|NaN|\bnull\b/);
    // EPA uses 1925 for pH and 1025 for fluoride; this site's fluoride page is /contaminants/1925.
    for (const [, page, label] of html.matchAll(/href="\/contaminants\/([A-Z0-9]+)" class="underline underline-offset-4">([^<]+)</g)) {
      if (page === "1925") assert.equal(label, "Fluoride");
      if (label === "pH") assert.fail(pwsid + ": pH links to a contaminant page");
    }
  }

  for (const [pwsid, name, official] of [
    ["NJ0714001", "Newark Water Department", "water.newarknj.gov/waterquality"],
    ["MI0002310", "City of Flint", "michigan.gov/egle/"],
    ["TX2270001", "Austin", "epa.gov/ccr"],
    ["MS0250008", "Jackson", "epa.gov/ccr"],
    ["MI0002360", "Village of Forestville", "epa.gov/ccr"],
    ["CA1910067", "Los Angeles-City, Dept. of Water", "epa.gov/ccr"],
    ["WY5680122", "USAF F.E. Warren AFB", "epa.gov/ccr"],
  ]) {
    const path = "/pws/" + pwsid;
    const { html } = await getHtml(path);
    assert.ok(html.includes(name), path);
    assert.ok(html.includes(official), path);
    checkRecords(html, pwsid);
    // Only larger systems with lead and PFAS results may be listed in search engines.
    const record = epaRecord(pwsid);
    const listed = record.population > 10_000 && Boolean(record.lead && record.pfas);
    assert.ok(html.includes(`name="robots" content="${listed ? "index" : "noindex"}, follow"`), path + ": robots");
    assert.ok(html.includes(`rel="canonical" href="${canonicalOrigin}${path}"`), path);
    assert.doesNotMatch(html, /Above federal limit|sampling-chart|Filters certified for these contaminants|Data as of/i, path);
  }

  // IDs are case-sensitive. Windows can't test that: its file system gives both spellings one cache file.
  const lowerCase = process.platform === "win32" ? [] : ["nj0714001"];
  for (const pwsid of ["XX0000000", "constructor", ...lowerCase]) {
    const { html } = await getHtml("/pws/" + pwsid, 404);
    assert.match(html, /name="robots" content="noindex/);
  }
  console.log("PASS system pages match the EPA files");

  const { html: directory } = await getHtml("/pws");
  assert.ok(plain(directory).includes(`${summary.counts.systems.toLocaleString("en-US")} active community water systems`));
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
  assert.doesNotMatch(sitemap, /<loc>[^<]*\/pws\/(?!state\/)[^<]+<\/loc>/);
  assert.equal([...sitemap.matchAll(/\/pws\/state\/[a-z-]+<\/loc>/g)].length, 56);
  const { html: robots } = await getHtml("/robots.txt");
  for (const file of ["/sitemap.xml", "/pws/sitemap.xml"]) assert.ok(robots.includes(`Sitemap: ${canonicalOrigin}${file}`), file);

  // The system sitemap lists exactly the systems whose pages allow indexing.
  const { html: systemSitemap } = await getHtml("/pws/sitemap.xml");
  const expectedSystems = directoryRows.map(([id]) => epaRecordFast(id))
    .filter((s) => s.population > 10_000 && s.lead && s.pfas).map((s) => s.id).sort();
  assert.ok(expectedSystems.length > 4000);
  assert.deepEqual([...systemSitemap.matchAll(/<loc>[^<]*\/pws\/([A-Z0-9]{9})<\/loc>/g)].map((m) => m[1]).sort(), expectedSystems);

  // The directory file agrees with the records it is built from.
  assert.equal(directoryRows.length, summary.counts.systems);
  for (const [id, name, state, counties, population, lead, below, , open] of directoryRows) {
    const s = epaRecordFast(id);
    assert.deepEqual([name, state, counties, population, lead, below, open], [s.name, s.state ?? null, s.counties?.join(", ") ?? null,
      s.population, s.lead?.[0][2] ?? null, s.lead?.[0][3] ?? false, s.health?.open ?? 0], id);
  }
  for (const [slug, code] of [["ohio", "OH"], ["texas", "TX"], ["guam", "GU"], ["puerto-rico", "PR"]]) {
    const { html } = await getHtml("/pws/state/" + slug);
    const rows = directoryRows.filter((row) => row[2] === code);
    const count = (value) => value.toLocaleString("en-US");
    const text = plain(html);
    assert.ok(text.includes(`EPA lists ${count(rows.length)} active community water systems here`), slug);
    assert.ok(text.includes(`>${count(rows.filter((row) => row[5] > 0.015 && row[7] !== 1).length)}<`), slug + ": lead count");
    assert.ok(text.includes(`>${count(rows.filter((row) => row[8] > 0).length)}<`), slug + ": open violations");
    assert.ok(text.includes(`>${count(rows.filter((row) => row[9] === true).length)}<`), slug + ": PFAS count");
    for (const [id] of rows.slice(0, 5)) assert.ok(html.includes(`href="/pws/${id}"`), slug + ": " + id);
    assert.doesNotMatch(html, /name="robots" content="noindex/);
    assert.doesNotMatch(text.replace(/<script\b[\s\S]*?<\/script\b[^>]*>/gi, " "), /undefined|NaN|>null</);
  }
  await getHtml("/pws/state/OH", 404);

  // A lone lead spike is still shown as above the action level, with a caution.
  const { html: spike } = await getHtml("/pws/OH5703512");
  assert.match(plain(spike), /470 ppb/);
  assert.match(plain(spike), /Above the 15 ppb action level/);
  assert.match(spike, /far above every other result listed for this system/);
  assert.doesNotMatch(spike.match(/<meta name="description"[^>]*>/)[0], /470/);

  for (const [query, id] of [["dayton public", "OH5703512"], ["OH5703512", "OH5703512"], ["flint michigan", "MI0002310"], ["o'connor", null], ["Newark Water Department", "NJ0714001"]]) {
    const { html, response } = await getHtml("/pws/search?" + new URLSearchParams({ q: query }));
    if (id) assert.ok(html.includes(`href="/pws/${id}"`), query);
    else assert.match(html, /systems? match/);
    assert.match(html, /name="robots" content="noindex, follow"/);
    assert.equal(response.headers.get("referrer-policy"), "no-referrer");
    assert.match(response.headers.get("cache-control") ?? "", /no-store/);
  }
  assert.match((await getHtml("/pws/search?q=07102")).html, /looks like a ZIP code/);
  assert.match((await getHtml("/pws/search?q=zzzzqq")).html, /No active community water system matches/);
  assert.doesNotMatch((await getHtml("/pws/search?q=" + encodeURIComponent("<script>alert(1)</script>"))).html, /<script>alert\(1\)/);
  await getHtml("/pws/search");
  console.log("PASS state pages, name search and the system sitemap match the EPA files");
  const directoryEntry = [...sitemap.matchAll(/<url>[\s\S]*?<\/url>/g)].find(
    ([entry]) => entry.includes(`<loc>${canonicalOrigin}/pws</loc>`),
  );
  assert.ok(directoryEntry);
  assert.ok(directoryEntry[0].includes(`<lastmod>${summary.retrieved}</lastmod>`));
  // A build must not change these dates by itself.
  for (const [, date] of sitemap.matchAll(/<lastmod>([^<]+)<\/lastmod>/g)) assert.match(date, /^\d{4}-\d{2}-\d{2}$/);

  const { html: home } = await getHtml("/");
  assert.ok(plain(home).includes(`${summary.counts.systems.toLocaleString("en-US")} water systems`));
  assert.match(home, /The lookup uses your ZIP code, which can have several suppliers/);
  assert.doesNotMatch(home, /EPA ECHO|WaterQualityLens|MI0002360|180% of MCL|27 µg\/L|data.*weekly refresh/i);
  assert.doesNotMatch(home, /TEMM service boundaries|address-level tap water quality intelligence|location precision|grade each address match|address-mapping confidence|3-tier|ZIP 48503|illustrative service area|wql-mains|wql-ping/i);
  const { html: methodology } = await getHtml("/methodology");
  assert.doesNotMatch(methodology, /EPA ECHO|Point-in-polygon resolution|TEMM service boundaries/i);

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
    ["PB90", ["15 parts per billion", "10 ppb beginning November 1, 2027", "90th-percentile", "Class I particulate", summary.leadCopper.PB90.over15ppb.toLocaleString("en-US")]],
    ["CU90", ["1.3 mg/L", summary.leadCopper.CU90.systems.toLocaleString("en-US")]],
    ["1925", [">1025<", "4 mg/L", summary.violations["1025"].systems.toLocaleString("en-US")]],
    ["PFOA", ["4 ng/L", "April 26, 2029", "April 26, 2031", summary.pfas.PFOA.aboveLimit.toLocaleString("en-US")]],
    ["GENX", ["10 ng/L", "April 26, 2029", "proposed removing the federal limits"]],
  ]) {
    const path = "/contaminants/" + code;
    const { html } = await getHtml(path);
    for (const marker of markers) assert.ok(html.includes(marker), path + " missing " + marker);
    assert.match(html, /Check your own system/);
    assert.match(html, /Last updated: /);
    assert.match(html, /"dateModified":"\d{4}-\d{2}-\d{2}"/);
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

  const supplierReport = /Possible supplier for ZIP code|EPA records for/i;
  const cheyenneReport = /Cheyenne Board of Public Utilities|WY5600011|Possible supplier for ZIP code 82001/i;

  function checkPrivateReportHeaders(response) {
    assert.equal(response.headers.get("x-robots-tag"), "noindex, nofollow");
    assert.match(response.headers.get("cache-control") ?? "", /no-store/);
    assert.equal(response.headers.get("referrer-policy"), "no-referrer");
  }

  const { html: shortHtml, response: shortResponse } = await getHtml("/results");
  assert.match(shortHtml, /<title>[^<]*Water report/);
  assert.match(shortHtml, /Enter your ZIP code/);
  assert.match(shortHtml, /name="robots" content="noindex, nofollow"/);
  assert.doesNotMatch(shortHtml, supplierReport);
  checkPrivateReportHeaders(shortResponse);
  assert.equal((await fetch(origin + "/api/lookup?address=SyntheticStreet")).status, 422);

  function checkCandidateHtml(html, zip) {
    const [[pwsid]] = zipIndex[zip];
    checkRecords(html, pwsid);
    assert.match(html, /Possible supplier for ZIP code/);
    assert.match(html, /a ZIP code can’t confirm who supplies your address/);
    assert.equal(html.includes("We matched it using information published by the supplier or its state."), zipIndex[zip][0][2] === true);
    for (const [id] of zipIndex[zip].length > 1 ? zipIndex[zip] : []) assert.ok(html.includes(`href="/pws/${id}"`), id);
    assert.doesNotMatch(html, forbidden);
    assert.doesNotMatch(html, /EPA ECHO|% confidence|filters certified for your|supplying water system/i);
  }

  function checkPayload(report, zip) {
    const expected = zipIndex[zip] ?? [];
    assert.deepEqual(report.candidates.map((c) => [c.pwsid, c.residents_in_zip, ...(c.matched_by_hand ? [true] : [])]), expected);
    assert.equal(report.utility?.pwsid ?? null, expected[0]?.[0] ?? null);
    assert.deepEqual(report.records, expected.length ? epaRecord(expected[0][0]) : null);
    assert.equal(report.meta.resolution, expected.length ? "ZIP_REGISTRY" : "NONE");
    assert.equal(report.multi_system_warning, expected.length > 1);
    assert.equal(report.data_freshness.sdwis_reported_through, summary.sdwisThrough);
    assert.equal(report.sources.length, summary.sources.length);
    assert.match(report.disclaimers[0], /cannot confirm service/);
    assert.doesNotMatch(JSON.stringify(report), forbidden);
  }

  async function setReportContext(zip) {
    const response = await fetch(origin + "/api/report", {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ zip }),
    });
    assert.equal(response.status, 204);
    checkPrivateReportHeaders(response);
    const cookie = response.headers.get("set-cookie");
    assert.match(cookie, /Path=\/results/i);
    assert.match(cookie, /HttpOnly/i);
    assert.match(cookie, /Max-Age=300/i);
    assert.match(cookie, /SameSite=Lax/i);
    const context = cookie.split(";")[0];
    assert.equal(context, "water-zip=" + zip);
    return context;
  }

  async function getReport(zip) {
    const result = await getHtml("/results", 200, await setReportContext(zip));
    checkPrivateReportHeaders(result.response);
    assert.doesNotMatch(result.html, /<title>[^<]*\d{5}|[?&]address=/i);
    return result;
  }

  const staleCookie = await setReportContext("82001");
  const { html: staleControl } = await getHtml("/results", 200, staleCookie);
  assert.match(staleControl, cheyenneReport);
  checkCandidateHtml(staleControl, "82001");
  for (const cookie of ["", staleCookie]) {
    const { html, response } = await getHtml("/results?zip=96729", 200, cookie);
    assert.match(plain(html), /Possible supplier for ZIP code 96729/);
    assert.match(html, /<h1\b[^>]*>Hoolehua<\/h1>/);
    assert.doesNotMatch(plain(html), cheyenneReport);
    checkCandidateHtml(html, "96729");
    checkPrivateReportHeaders(response);
    assert.match(html, /name="robots" content="noindex, nofollow"/);
    assert.equal(response.headers.get("set-cookie"), null);
  }
  const noCandidate = await getHtml("/results?zip=00003", 200, staleCookie);
  assert.match(noCandidate.html, /<h1\b[^>]*>00003<\/h1>/);
  assert.match(plain(noCandidate.html), /We couldn't confirm your water system/);
  assert.doesNotMatch(noCandidate.html, supplierReport);
  assert.doesNotMatch(noCandidate.html, cheyenneReport);
  checkPrivateReportHeaders(noCandidate.response);
  const { response: slashReport } = await getHtml("/results/?zip=96729", 308, staleCookie);
  const slashTarget = new URL(slashReport.headers.get("location"), origin);
  assert.equal(slashTarget.pathname + slashTarget.search, "/results?zip=96729");
  assert.equal(slashReport.headers.get("set-cookie"), null);
  checkPrivateReportHeaders(slashReport);
  console.log("PASS absent input, fresh and conflicting-cookie Hoolehua URLs, and no-candidate ZIP");

  for (const path of [
    "/results?zip=",
    "/results?zip=QA_INVALID_ZIP",
    "/results?zip=96729&zip=82001",
    "/results?zip=96729&zip=96729",
    "/results?address=QA_LEGACY_STREET&zip=96729",
    "/results?dwelling_type=SINGLE_FAMILY&zip=96729",
    "/results/?address=QA_LEGACY_STREET&dwelling_type=SINGLE_FAMILY&zip=96729",
  ]) {
    const { html, response } = await getHtml(path, 307, staleCookie);
    const target = new URL(response.headers.get("location"), origin);
    // NextURL can normalize a loopback host to localhost.
    assert.ok([origin + "/results", "http://localhost:" + port + "/results"].includes(target.href), target.href);
    const cleared = response.headers.get("set-cookie") ?? "";
    assert.match(cleared, /^water-zip=;/i);
    assert.match(cleared, /;\s*Path=\/results(?:;|$)/i);
    assert.match(cleared, /;\s*Max-Age=0(?:;|$)/i);
    checkPrivateReportHeaders(response);
    assert.doesNotMatch(html, /QA_INVALID_ZIP|QA_LEGACY_STREET|SINGLE_FAMILY/);
    assert.doesNotMatch(html, supplierReport);
  }
  console.log("PASS blank, malformed, duplicate and legacy URLs strip input and expire the cookie");

  for (const [address, pwsid] of reports) {
    const { html } = await getReport(address);
    checkCandidateHtml(html, address);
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
      assert.equal(report.meta.registry_status, "candidates");
      assert.equal(report.multi_system_count, zipIndex[address].length);
      checkPayload(report, address);
    }
  }

  // No match, no ZIP and the ZIP codes with the most suppliers. 85001 has only PO boxes, so its match
  // comes from the ZIP codes that systems reported to EPA.
  const busiest = Object.keys(zipIndex).find((zip) => zipIndex[zip].length === 12);
  for (const [address, status] of [
    ["QA FIXTURE 00003", "no_candidates"],
    ["QA FIXTURE 78701", "candidates"],
    ["QA FIXTURE 85001", "candidates"],
    ["QA FIXTURE 39201", "candidates"],
    ["QA FIXTURE " + busiest, "candidates"],
    ["NEWARK QA WITH NO ZIP", "not_queried"],
    ["07102 QA STREET WITHOUT ZIP", "not_queried"],
    ["48503 QA STREET 07102-1234", "candidates"],
  ]) {
    const response = await fetch(origin + "/api/lookup", {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ address }),
    });
    assert.match(response.headers.get("cache-control") ?? "", /no-store/);
    assert.equal(response.status, 200);
    const report = await response.json();
    const zip = address.match(/(?:^|[\s,])(\d{5})(?:-\d{4})?$/)?.[1];
    assert.equal(report.meta.registry_status, status, address);
    assert.equal(report.multi_system_count, zip ? (zipIndex[zip] ?? []).length : null);
    checkPayload(report, zip);
    assert.doesNotMatch(JSON.stringify(report), /QA FIXTURE|QA STREET/);
    if (!zip) { assert.equal(status, "not_queried"); continue; }
    const { html } = await getReport(zip);
    if (status === "candidates") checkCandidateHtml(html, zip);
    else {
      assert.match(html, /We couldn(?:'|&#x27;)t confirm your water system/);
      assert.match(html, /link no active community water system to this ZIP code/);
    }
  }
  console.log("PASS public records, directory, reference thresholds, sitemap, and offline lookups");

  // Exercise the actual form, including the request body and final hydrated document.
  if (process.env.CHROME_BIN) {
    const browser = await chromium.launch(process.env.CHROME_BIN === "google-chrome"
      ? { channel: "chrome", headless: true }
      : { executablePath: process.env.CHROME_BIN, headless: true });
    try {
      for (const [zip] of reports) {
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
        checkCandidateHtml(await page.content(), zip);
        assert.deepEqual(posts, [JSON.stringify({ zip })]);
        assert.doesNotMatch(JSON.stringify(seen) + await page.title() + output, /SyntheticStreet, QA|123(?:%20|\+| )SyntheticStreet/i);
        assert.doesNotMatch(await page.title(), /\d{5}/);
        assert.equal(await page.locator('script[src*="googletagmanager"]').count(), 0);
        assert.equal(await page.evaluate(() => document.cookie.includes("water-zip")), false);
        await page.close();
      }
      console.log("PASS private ZIP form submitting only ZIP in Chrome");

      const context = await browser.newContext({ viewport: { width: 390, height: 844 } });
      await context.route("**/*", (route) =>
        new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
      const page = await context.newPage();
      const reportCookie = async () => (await context.cookies(origin + "/results")).find(({ name }) => name === "water-zip");
      const seeded = await context.request.post(origin + "/api/report", { data: { zip: "82001" } });
      assert.equal(seeded.status(), 204);
      const cookie = await reportCookie();
      assert.equal(cookie?.value, "82001");
      assert.equal(cookie?.httpOnly, true);
      await page.goto(origin + "/results", { waitUntil: "networkidle" });
      assert.match(await page.locator("main").innerText(), cheyenneReport);
      await page.goto(origin + "/results?zip=96729", { waitUntil: "networkidle" });
      const main = await page.locator("main").innerText();
      assert.match(main, /Possible supplier for ZIP code 96729[\s\S]*Hoolehua[\s\S]*HI0000230/i);
      assert.doesNotMatch(main, cheyenneReport);
      assert.equal((await reportCookie())?.value, "82001");

      await context.addCookies([{ ...cookie, expires: Math.floor(Date.now() / 1000) - 60 }]);
      assert.equal(await reportCookie(), undefined);
      const expired = await page.goto(origin + "/results", { waitUntil: "networkidle" });
      assert.doesNotMatch(await expired.request().headerValue("cookie") ?? "", /water-zip/);
      assert.match(await page.locator("main").innerText(), /Enter your ZIP code/);
      assert.doesNotMatch(await page.locator("main").innerText(), supplierReport);

      for (const path of ["/results?zip=", "/results/?address=QA_LEGACY_STREET&dwelling_type=SINGLE_FAMILY&zip=96729"]) {
        assert.equal((await context.request.post(origin + "/api/report", { data: { zip: "82001" } })).status(), 204);
        await page.goto(origin + path, { waitUntil: "networkidle" });
        assert.equal(page.url(), origin + "/results");
        assert.equal(await reportCookie(), undefined);
        assert.match(await page.locator("main").innerText(), /Enter your ZIP code/);
        assert.doesNotMatch(await page.locator("main").innerText(), supplierReport);
      }
      await context.close();
      console.log("PASS browser honors the explicit ZIP, omits an expired cookie and clears sanitized requests");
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
  assert.doesNotMatch(output, /Unexpected external request:|EPA dataset could not be read|QA_INVALID_ZIP|QA_LEGACY_STREET/, output);
}
