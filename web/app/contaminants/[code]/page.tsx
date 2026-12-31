import { SITE_NAME, SITE_URL } from "@/lib/site";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { Card, Container, Eyebrow, Pill, Section } from "@/components/ui";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { Prose } from "@/components/institutional/Prose";
import { FilterGuidance } from "@/components/FilterGuidance";
import { CONTAMINANTS, CONTAMINANT_BY_CODE } from "@/lib/data";
import { NITRATE_CODES, NITRATE_WARNING } from "@/lib/constants";
import { CCR_LANGUAGE, COMMON_SOURCES, epaCode, nationalFigure, REFERENCE_CHECKED } from "@/lib/contaminant-facts";
import { formatDate } from "@/lib/format";
import {
  reference, CA_CHROMIUM, CA_SCHEDULE, CA_DATES, COLIFORM_RULE, EPA_CHROMIUM, EPA_STANDARDS, LEAD_AND_COPPER_RULE,
  PFAS_COMPLIANCE_DATE, PFAS_EXTENSION_PROPOSAL, PFAS_RESCISSION_PROPOSAL, PFAS_RULE, usesActionLevel,
} from "@/lib/regulatory-reference";

export const dynamicParams = false;


export function generateStaticParams() {
  return CONTAMINANTS.map((c) => ({ code: c.code }));
}


export async function generateMetadata(
  props: {
    params: Promise<{ code: string }>;
  }
): Promise<Metadata> {
  const params = await props.params;
  const c = CONTAMINANT_BY_CODE.get(params.code.toUpperCase());
  if (!c) {
    return { title: "Contaminant not found", robots: { index: false, follow: true } };
  }
  const info = reference(c);
  const description = c.name + " in drinking water. " + info.summary;
  return {
    title: { absolute: c.name + " in Drinking Water — " + info.title },
    description,
    alternates: { canonical: `/contaminants/${c.code}` },
    openGraph: {
      title: `${c.name} in Drinking Water · ${SITE_NAME}`,
      description,
      type: "article",
      url: `/contaminants/${c.code}`,
    },
  };
}

function RuleDetails({ code }: { code: string }) {
  if (CONTAMINANT_BY_CODE.get(code)?.category === "PFAS") {
    const kept = code === "PFOA" || code === "PFOS";
    return <>
      <p><strong>The 2024 rule is still in the federal regulations.</strong> Water systems have until {PFAS_COMPLIANCE_DATE} to meet it, so a result above a 2024 limit today isn’t a violation of that limit.</p>
      {kept
        ? <p>On May 20, 2026, EPA proposed letting water systems ask for two more years, until April 26, 2031, to meet the PFOA and PFOS limits. The limits themselves would stay the same. <a href={PFAS_EXTENSION_PROPOSAL}>EPA’s proposal</a> was not final when we last checked.</p>
        : <p>On May 20, 2026, EPA proposed removing the federal limits for PFHxS, PFNA and GenX, along with the mixture rule that covers those three and PFBS. <a href={PFAS_RESCISSION_PROPOSAL}>EPA’s proposal</a> was not final when we last checked. Your state may set its own limit.</p>}
      <p>PFAS results are usually in parts per trillion, written as ng/L. Compliance will use a running yearly average, so one high sample does not decide it. <a href={PFAS_RULE}>EPA’s PFAS rule and updates</a></p>
    </>;
  }
  switch (code) {
    case "CR6":
      return <>
        <p><strong>California’s drinking water limit for hexavalent chromium is 10 µg/L.</strong> California’s public health goal of 0.02 µg/L is advisory. The federal limit of 100 µg/L applies to total chromium, which includes several forms of chromium.</p>
        <p>Check whether your utility report lists hexavalent chromium or total chromium. California’s compliance date depends on the size of the water system. Use the report for your system and year to check whether the standard applied and whether the utility reported a violation.</p>
        <h3>When does California’s limit apply?</h3>
        <p>For community water systems, use the number of service connections on October 1, 2024, when the rule took effect.</p>
        <dl className="my-5 divide-y divide-hairline">
          {CA_DATES.map(([size, date]) => (
            <div key={size} className="grid gap-1 py-3 sm:grid-cols-2">
              <dt>{size} connections</dt><dd className="font-semibold">{date}</dd>
            </div>
          ))}
        </dl>
        <p><a href={CA_CHROMIUM}>California limit and health goal</a> · <a href={CA_SCHEDULE}>California compliance dates</a> · <a href={EPA_CHROMIUM}>EPA total chromium standard</a></p>
      </>;
    case "1020":
      return <p>The <a href={EPA_CHROMIUM}>federal limit of 100 µg/L</a> covers all forms of chromium combined. A total chromium result cannot tell you how much is <Link href="/contaminants/CR6">hexavalent chromium</Link>. Check the substance and units in your utility’s report before comparing values.</p>;
    case "3100":
      return <>
        <p><strong>A positive total coliform result calls for follow-up.</strong> These bacteria help water providers check how well treatment and distribution systems are working. After a positive routine sample, providers generally have to collect repeat samples and test for E. coli. <a href="https://www.law.cornell.edu/cfr/text/40/141.859">Certain patterns of results or missed follow-up tests</a> require the provider to assess the system and correct any defects it finds.</p>
        <p>One positive result alone does not establish a federal violation. Check your supplier’s latest notice for any instructions that apply to your address.</p>
        <p><a href={COLIFORM_RULE}>EPA Revised Total Coliform Rule</a></p>
      </>;
    case "3014":
      return <>
        <p><strong>E. coli in drinking water can indicate fecal contamination.</strong> If your supplier or local health department issues a <a href="https://www.cdc.gov/water-emergency/about/drinking-water-advisories-an-overview.html">drinking water advisory</a>, follow its instructions right away. Check the notice for the affected area and current guidance.</p>
        <p>The <a href="https://www.law.cornell.edu/cfr/text/40/141.52">federal health goal</a> for E. coli is zero. A water system’s compliance depends on the pattern of routine and repeat test results and whether the provider completed required follow-up testing. Check the utility or regulator’s finding for the sampling period.</p>
        <p><a href={COLIFORM_RULE}>EPA rule summary</a> · <a href="https://www.law.cornell.edu/cfr/text/40/141.63">Federal compliance criteria</a></p>
      </>;
    case "PB90":
      return <>
        <p><strong>A utility report cannot tell you the lead level at your own faucet.</strong> The federal action level applies to the water system’s 90th-percentile tap monitoring result—not a numeric federal MCL. Crossing it triggers additional requirements for the supplier. The federal health goal (MCLG) is 0 mg/L (zero). Plumbing in your building can affect your water, so ask your utility about testing your tap.</p>
        <p>For monitoring periods under the federal rule immediately before November 1, 2027, the lead action level is 15 parts per billion (ppb). Under the EPA Lead and Copper Rule Improvements (LCRI), EPA lists 0.010 mg/L (10 ppb beginning November 1, 2027). Check the rule that applies to the location and monitoring period in your report.</p>
        <p><a href="https://www.epa.gov/ground-water-and-drinking-water/lead-and-copper-rule-improvements">EPA Lead and Copper Rule Improvements (LCRI)</a> · <a href={EPA_STANDARDS}>EPA drinking water regulations, note 7</a> · <a href="https://www.epa.gov/lead/frequent-questions-about-lead-drinking-water">EPA guidance on lead in drinking water</a> · <Link href="/standards/nsf-42-vs-53-vs-58-vs-372">NSF/ANSI 42 vs. 53 vs. 58 vs. 372 lead filter guide</Link></p>
      </>;
    case "CU90":
      return <p>The copper action level of 1.3 mg/L applies to the system’s 90th-percentile result. It stays the same when the new lead rules start on November 1, 2027. A sample from one faucet cannot establish the system’s compliance. Ask your utility about tap testing if you are concerned about your plumbing.</p>;
    default:
      return <>
        <p>Check the substance, units, dates and sampling method in your utility’s annual report. A maximum contaminant level (MCL) sets a regulatory limit. A maximum contaminant level goal (MCLG) is a public health target. A single measurement may not represent the compliance period.</p>
        {NITRATE_CODES.has(code) && <p><strong>{NITRATE_WARNING}</strong></p>}
        <p><a href={EPA_STANDARDS}>Check EPA’s drinking water standards and notes</a></p>
      </>;
  }
}

export default async function ContaminantPage(props: { params: Promise<{ code: string }> }) {
  const params = await props.params;
  const c = CONTAMINANT_BY_CODE.get(params.code.toUpperCase());
  if (!c) notFound();
  const info = reference(c);
  const from = COMMON_SOURCES[c.code];
  const national = nationalFigure(c.code);
  const url = `${SITE_URL}/contaminants/${c.code}`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    "@id": url,
    url,
    name: `${c.name} in Drinking Water`,
    description: info.summary,
    dateModified: REFERENCE_CHECKED,
    about: { "@type": "Thing", name: c.name },
    isPartOf: { "@type": "WebSite", "@id": `${SITE_URL}/#website`, name: SITE_NAME, url: SITE_URL },
    citation: [EPA_STANDARDS, CCR_LANGUAGE],
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <Section tone="sunken" density="tight" className="pb-10">
        <Container>
          <Breadcrumbs
            items={[
              { label: "Home", href: "/" },
              { label: "Contaminant glossary", href: "/contaminants" },
              { label: c.name },
            ]}
          />

          <div className="mt-6 max-w-3xl animate-fade-up">
            <div className="flex items-center gap-3">
              <Eyebrow>{c.category}</Eyebrow>
              <Pill tone="ink">{epaCode(c.code)}</Pill>
            </div>
            <h1 className="text-display-2 text-ink-900 dark:text-white">
              {c.name}
            </h1>
            <p data-aeo-answer="true" className="mt-4 text-lede text-ink-600 dark:text-ink-300">
              {info.summary} Review the {info.label.toLowerCase()} ({info.value}), public health goal ({info.goal}), common sources, and NSF/ANSI filter verification steps below.
            </p>
            <p className="mt-3 text-sm text-ink-600 dark:text-ink-300">
              Last updated: <time dateTime={REFERENCE_CHECKED} className="font-mono">{REFERENCE_CHECKED}</time>
            </p>
          </div>
          <dl className="mt-8 grid gap-4 sm:grid-cols-2">
            {[[info.label, info.value], [info.goalLabel, info.goal]].map(([label, value]) => (
              <div key={label} className="rounded-2xl border border-hairline bg-surface-raised p-6">
                <dt className="text-sm font-medium text-ink-600 dark:text-ink-300">{label}</dt>
                <dd className="mt-2 text-title-1 text-ink-900 dark:text-white">{value}</dd>
              </div>
            ))}
          </dl>
        </Container>
      </Section>
      {from || national ? (
        <Section id="in-drinking-water" density="tight">
          <Container>
            <div className="grid gap-6 md:grid-cols-2">
              {from ? (
                <Card className="p-6">
                  <h2 className="text-title-2">How it gets into water</h2>
                  <p className="mt-3 leading-relaxed text-ink-700 dark:text-ink-200">{from}</p>
                  {info.summary !== c.health_effects && c.health_effects ? (
                    <p className="mt-3 leading-relaxed text-ink-700 dark:text-ink-200">{c.health_effects}</p>
                  ) : null}
                  <a className="mt-4 inline-block text-sm font-semibold underline underline-offset-4" href={CCR_LANGUAGE}>Federal wording for water reports</a>
                </Card>
              ) : null}
              {national ? (
                <Card className="p-6">
                  <h2 className="text-title-2">Across the United States</h2>
                  <p className="mt-3 leading-relaxed text-ink-700 dark:text-ink-200">
                    <strong className="mr-1 text-title-1 tabular-nums text-ink-900 dark:text-white">{national.value}</strong>{" "}
                    {national.text}
                  </p>
                  <a className="mt-4 inline-block text-sm font-semibold underline underline-offset-4" href={national.href}>{national.source}</a>
                </Card>
              ) : null}
            </div>
          </Container>
        </Section>
      ) : null}
      <Section id="regulation" tone={from || national ? "sunken" : "base"}>
        <Container>
          <div className="grid gap-8 lg:grid-cols-[2fr_1fr]">
            <div>
              <h2 className="mb-5 text-title-1">{c.code === "PB90" ? "Lead at your tap" : "How to read your water report"}</h2>
              <Prose>
                <RuleDetails code={c.code} />
                {usesActionLevel(c.code) && <p>Under the <a href={LEAD_AND_COPPER_RULE}>Lead and Copper Rule</a>, the system’s 90th-percentile tap monitoring result can trigger requirements for the supplier.</p>}
              </Prose>
            </div>
            <aside>
              <Card className="p-6">
                <h2 className="text-title-2">Check your own system</h2>
                <p className="my-4 text-ink-600 dark:text-ink-300">This page covers the rule, not your water. Enter your ZIP code to see what EPA’s records list for the systems near you, then check your supplier’s report.</p>
                <p className="space-y-2">
                  <Link className="block font-semibold underline underline-offset-4" href="/#lookup">Look up a ZIP code</Link>
                  <a className="block font-semibold underline underline-offset-4" href="https://www.epa.gov/ccr">Find your Consumer Confidence Report</a>
                </p>
              </Card>
            </aside>
          </div>
        </Container>
      </Section>
      <Section id="hardware" tone={from || national ? "base" : "sunken"}>
        <Container>
          <h2 id="certifications" className="mb-5 text-title-1">{c.code === "PB90" ? "How to check a filter’s lead claim" : "How to check a filter claim"}</h2>
          <FilterGuidance lead={c.code === "PB90"} />
          <Link className="mt-6 inline-block font-semibold underline underline-offset-4" href="/registry">Browse the filter registry</Link>
        </Container>
      </Section>
    </>
  );
}
