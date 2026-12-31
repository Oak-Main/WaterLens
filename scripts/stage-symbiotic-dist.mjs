#!/usr/bin/env node
/**
 * Stages a clean Symbiotic AEO + GEO lint directory from Next.js App Router
 * build output (`web/.next/server/app`) and `web/public` without mutating the
 * rendered HTML, and emits deterministic `/data/page-facts.json`.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { parseHtmlDocument } from './aeo-geo-lint.mjs';
import { computeSubstantiveHashes } from './build-symbiotic-geo.mjs';

const INDEXNOW_KEY = 'd390aee0a606d453b3585684871efd3e';
const DOMAIN_ID = 'dom_taptoglass';
const CANONICAL_ORIGIN = 'https://www.taptoglass.com';
const VERTICAL = 'CALCULATOR_UTILITY';
const DEFAULT_CITATIONS = [
  'https://www.epa.gov/ground-water-and-drinking-water/lead-and-copper-rule-improvements',
  'https://www.epa.gov/water-research/consumer-tool-identifying-point-use-and-pitcher-filters-certified-reduce-lead',
  'https://echo.epa.gov/tools/data-downloads',
  'https://info.nsf.org/Certified/DWTU/',
];
const EXCLUDED_HTML = new Set([
  '_global-error.html',
  '_not-found.html',
  '404.html',
  '500.html',
  '_error.html',
  'offline.html',
  '200.html',
]);
const EXCLUDED_ROUTES = new Set([
  '/legal',
  '/privacy',
  '/privacy-policy',
  '/terms',
  '/affiliate-disclosure',
]);

function walkElements(node, visitor, includeHidden = false) {
  for (const child of node.children || []) {
    if (child.type !== 'element') continue;
    const isHidden =
      'hidden' in child.attrs ||
      (child.attrs['aria-hidden'] || '').toLowerCase() === 'true';
    if (!includeHidden && isHidden) continue;
    visitor(child);
    walkElements(child, visitor, includeHidden);
  }
}

function queryAll(root, predicate, includeHidden = false) {
  const out = [];
  walkElements(root, (el) => { if (predicate(el)) out.push(el); }, includeHidden);
  return out;
}

function rawTextOf(node) {
  return (node.children || []).filter((c) => c.type === 'text').map((c) => c.text).join('');
}

function textContentOf(node) {
  const skip = new Set(['script', 'style', 'noscript', 'template']);
  const parts = [];
  function collect(cur) {
    if (cur.type === 'text') {
      parts.push(cur.text);
      return;
    }
    if (cur.type === 'element') {
      if (skip.has(cur.tag)) return;
      if ('hidden' in cur.attrs || (cur.attrs['aria-hidden'] || '').toLowerCase() === 'true') return;
      for (const ch of cur.children) collect(ch);
    }
  }
  collect(node);
  return parts.join(' ').replace(/\s+/g, ' ').trim();
}

function copyHtmlFiles(srcDir, dstDir, collected = []) {
  for (const entry of fs.readdirSync(srcDir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    const srcPath = path.join(srcDir, entry.name);
    const dstPath = path.join(dstDir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === '_aeo_kv') continue;
      copyHtmlFiles(srcPath, dstPath, collected);
    } else if (entry.isFile() && entry.name.endsWith('.html')) {
      if (EXCLUDED_HTML.has(entry.name)) continue;
      fs.mkdirSync(path.dirname(dstPath), { recursive: true });
      fs.copyFileSync(srcPath, dstPath);
      collected.push(dstPath);
    }
  }
  return collected;
}

function routeForFile(distDir, filePath) {
  const rel = path.relative(distDir, filePath).replace(/\\/g, '/');
  if (rel === 'index.html') return '/';
  if (rel.endsWith('/index.html')) return `/${rel.slice(0, -'index.html'.length)}`;
  return `/${rel.replace(/\.html$/i, '')}`;
}

function main() {
  const args = new Set(process.argv.slice(2));
  const writePublic = args.has('--write-public');
  const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
  const nextAppDir = path.join(repoRoot, 'web', '.next', 'server', 'app');
  const publicDir = path.join(repoRoot, 'web', 'public');
  const stageDir = path.join(repoRoot, 'web', '.symbiotic-dist');

  if (!fs.existsSync(nextAppDir)) {
    console.error(`Missing Next.js build output: ${nextAppDir}. Run "npm run build" in web/ first.`);
    return 1;
  }

  fs.rmSync(stageDir, { recursive: true, force: true });
  fs.mkdirSync(stageDir, { recursive: true });

  const htmlFiles = copyHtmlFiles(nextAppDir, stageDir);

  // Copy Next.js-generated robots.txt and sitemap.xml (.body files in App Router output)
  const robotsBody = path.join(nextAppDir, 'robots.txt.body');
  if (fs.existsSync(robotsBody)) {
    fs.copyFileSync(robotsBody, path.join(stageDir, 'robots.txt'));
  }
  const sitemapBody = path.join(nextAppDir, 'sitemap.xml.body');
  if (fs.existsSync(sitemapBody)) {
    fs.copyFileSync(sitemapBody, path.join(stageDir, 'sitemap.xml'));
  }

  // Copy static verification files from web/public
  for (const name of [`${INDEXNOW_KEY}.txt`, 'llms.txt']) {
    const src = path.join(publicDir, name);
    if (fs.existsSync(src)) {
      fs.copyFileSync(src, path.join(stageDir, name));
    }
  }

  // Extract machine-readable page facts from built HTML
  const pages = [];
  const siteApex = new URL(CANONICAL_ORIGIN).hostname.replace(/^www\./, '').toLowerCase();
  for (const htmlFile of htmlFiles) {
    const rawHtml = fs.readFileSync(htmlFile, 'utf8');
    const doc = parseHtmlDocument(rawHtml);
    const route = routeForFile(stageDir, htmlFile);
    const normRoute = (route === '/' ? '/' : route.replace(/\/+$/, '')).toLowerCase();
    const isNoindex =
      queryAll(
        doc,
        (el) =>
          el.tag === 'meta' &&
          ['robots', 'googlebot'].includes((el.attrs.name || '').toLowerCase()) &&
          /\b(?:noindex|none)\b/i.test(el.attrs.content || ''),
        true,
      ).length > 0;
    if (isNoindex || EXCLUDED_ROUTES.has(normRoute)) continue;

    const pageUrl = `${CANONICAL_ORIGIN}${route}`;
    const titleEl = queryAll(doc, (el) => el.tag === 'title', true)[0];
    const pageTitle = titleEl ? rawTextOf(titleEl).replace(/\s+/g, ' ').trim() : 'TapToGlass';

    const citations = [...DEFAULT_CITATIONS];
    for (const a of queryAll(doc, (el) => el.tag === 'a' && Boolean(el.attrs.href))) {
      const href = a.attrs.href.trim();
      if (!href.startsWith('https://')) continue;
      try {
        const host = new URL(href).hostname.replace(/^www\./, '').toLowerCase();
        if (host !== siteApex) citations.push(href);
      } catch {
        // ignore invalid href
      }
    }

    const entities = [];
    for (const s of queryAll(
      doc,
      (el) => el.tag === 'script' && (el.attrs.type || '').toLowerCase().trim() === 'application/ld+json',
      true,
    )) {
      try {
        const parsed = JSON.parse(rawTextOf(s));
        if (Array.isArray(parsed?.['@graph'])) entities.push(...parsed['@graph']);
        else if (Array.isArray(parsed)) entities.push(...parsed);
        else if (parsed && typeof parsed === 'object') entities.push(parsed);
      } catch {
        // ignore
      }
    }

    const pageDateModified =
      entities.map((e) => e?.dateModified).find((d) => typeof d === 'string' && d.trim()) ||
      '2026-12-22';

    const ansEl =
      queryAll(doc, (el) => 'data-aeo-answer' in el.attrs)[0] ||
      queryAll(doc, (el) => (el.attrs.class || '').split(/\s+/).includes('aeo-bluf'))[0] ||
      queryAll(doc, (el) => el.tag === 'p')[0];
    const answerLead = ansEl ? textContentOf(ansEl) : '';
    const structuredTexts = queryAll(doc, (el) => ['table', 'dl', 'ol', 'ul'].includes(el.tag)).map((el) =>
      textContentOf(el),
    );
    const uniqueCitations = Array.from(new Set(citations.filter((u) => u.startsWith('https://')))).sort();
    const { substantiveBodySha256, jsonldGraphSha256 } = computeSubstantiveHashes({
      answerLead,
      structuredTexts,
      citations: uniqueCitations,
      jsonLdGraph: { '@context': 'https://schema.org', '@graph': entities },
    });

    pages.push({
      page_url: pageUrl,
      route,
      title: pageTitle,
      vertical: VERTICAL,
      date_modified_utc: pageDateModified,
      answer_lead: answerLead,
      citations: uniqueCitations,
      substantive_body_sha256: substantiveBodySha256,
      jsonld_graph_sha256: jsonldGraphSha256,
    });
  }

  const factsPayload = {
    schema_version: '1.0.0',
    domain_id: DOMAIN_ID,
    canonical_origin: CANONICAL_ORIGIN,
    indexnow_key: INDEXNOW_KEY,
    generated_at_utc: '2026-12-22T00:00:00Z',
    pages,
  };
  const factsJson = `${JSON.stringify(factsPayload, null, 2)}\n`;

  const stageFactsPath = path.join(stageDir, 'data', 'page-facts.json');
  fs.mkdirSync(path.dirname(stageFactsPath), { recursive: true });
  fs.writeFileSync(stageFactsPath, factsJson, 'utf8');

  if (writePublic) {
    const publicFactsPath = path.join(publicDir, 'data', 'page-facts.json');
    fs.mkdirSync(path.dirname(publicFactsPath), { recursive: true });
    fs.writeFileSync(publicFactsPath, factsJson, 'utf8');
  }

  console.log(
    `stage-symbiotic-dist complete: pages=${pages.length} html_copied=${htmlFiles.length} write_public=${writePublic}`,
  );
  return 0;
}

process.exitCode = main();
