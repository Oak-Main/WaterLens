import { SITE_NAME } from "@/lib/site";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import {
  Container,
  Section,
  SectionHeading,
  Card,
  Eyebrow,
  Badge,

} from "@/components/ui";
import { Prose } from "@/components/institutional/Prose";
import {
  TableOfContents,
  type TocItem,
} from "@/components/institutional/TableOfContents";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { EPA_DATA } from "@/lib/epa-dataset";
import { monthYear } from "@/lib/epa-labels";
import { formatDate } from "@/lib/format";

export function generateMetadata(): Metadata {
  const title = "Methodology";
  const description =
    "How Tap to Glass matches ZIP codes to water systems, reads EPA’s lead, violation and PFAS records, and explains filter claims.";
  return {
    title,
    description,
    alternates: { canonical: "/methodology" },
    openGraph: {
      title: `${title} · ${SITE_NAME}`,
      description,
      type: "article",
      url: "/methodology",
    },
  };
}

const TOC: TocItem[] = [
  { id: "resolution", label: "01 · ZIP lookup" },
  { id: "data", label: "02 · Data sourcing" },
  { id: "matching", label: "03 · Filter claims" },
  { id: "sources", label: "04 · Data & licensing" },
];

const SOURCES: {
  name: string;
  role: string;
  license: string;
  tone: "brand" | "verdant" | "ink";
}[] = [
  {
    name: "EPA Safe Drinking Water Information System (SDWIS)",
    role: "System names and IDs, violations, and lead and copper results, from EPA’s quarterly national download.",
    license: "US government data",
    tone: "brand",
  },
  {
    name: "EPA Fifth Unregulated Contaminant Monitoring Rule (UCMR 5)",
    role: "Results for 29 PFAS and lithium, sampled from 2023 to 2025. We also use the ZIP codes that systems reported serving.",
    license: "US government data",
    tone: "brand",
  },
  {
    name: "EPA community water system service areas, version 3",
    role: "Mapped service areas matched to 2020 census blocks. EPA modeled some boundaries and collected others.",
    license: "Published by EPA",
    tone: "brand",
  },
  {
    name: "Census Bureau 2020 ZIP Code Tabulation Areas",
    role: "Links each census block to a ZIP area, so we can count the residents each system covers there.",
    license: "US government data",
    tone: "brand",
  },
  {
    name: "NSF/ANSI, WQA, and IAPMO certification registries",
    role: "Check the precise model, cartridge, reduction claim, capacity and operating conditions in a current directory listing.",
    license: "Consult the certifier’s current listing",
    tone: "verdant",
  },
];

/**
 * All four parts of the document carry a number, so the sequence never breaks
 * halfway down the page. Sits inside <Eyebrow>, which supplies the tracking.
 */
function StepLabel({ n, children }: { n: string; children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <span className="font-mono text-ink-500 dark:text-ink-400">{n}</span>
      <span aria-hidden="true" className="h-px w-5 bg-ink-300 dark:bg-white/25" />
      <span>{children}</span>
    </span>
  );
}

export default function MethodologyPage() {
  return (
    <>
      {/* Hero */}
      <Section className="bg-hero bg-grid" density="tight">
        <Container>
          <Breadcrumbs
            items={[{ label: "Home", href: "/" }, { label: "Methodology" }]}
          />
          <div className="mt-6 max-w-3xl animate-fade-up">
            <Eyebrow>Methodology</Eyebrow>
            <h1 className="text-display-1 text-ink-900 dark:text-white">
              How the water system lookup works
            </h1>
            <p className="mt-6 max-w-2xl text-lede text-ink-600 dark:text-ink-300">
              The lookup matches your ZIP code to EPA’s service-area map, then shows what EPA’s records list for each system.
              The filter registry explains how to check a reduction claim.
            </p>
            <div className="mt-8 flex flex-wrap gap-2.5">
              <Badge tone="brand">EPA service-area map</Badge>
              <Badge tone="verdant">EPA system records</Badge>
              <Badge tone="ink">Filter certification reference</Badge>
            </div>
          </div>
        </Container>
      </Section>

      <Section density="default">
        <Container>
          <div className="lg:grid lg:grid-cols-[16rem_1fr] lg:gap-12">
            <TableOfContents items={TOC} className="mb-10 lg:mb-0" />

            <div className="min-w-0 space-y-16 lg:space-y-24">
              {/* 01 — Address to PWS */}
              <section
                id="resolution"
                aria-labelledby="resolution-h"
                className="scroll-mt-24"
              >
                <SectionHeading
                  eyebrow={<StepLabel n="01">ZIP lookup</StepLabel>}
                  id="resolution-h"
                  title="Finding potential water systems"
                  lede="We compare your ZIP code with EPA’s map of service areas. Confirm your supplier on your water bill."
                />

                <Prose className="mt-6">
                  <p>
                    Our form sends only a five-digit ZIP code. EPA’s map gives a service area for {EPA_DATA.counts.withBoundary.toLocaleString("en-US")} of {EPA_DATA.counts.systems.toLocaleString("en-US")} active community water systems. For each ZIP area, we count the 2020 census residents inside each system’s service area and list the largest first. Some areas on the map hold far more residents than the system serves. We rank those systems by the number of people they serve instead and say so in the results. We also list systems that told EPA they serve the ZIP code but aren’t on the map there, and label them.
                  </p>
                  <p>
                    The match is a starting point. EPA estimated some boundaries, and they can differ from the real ones. The Census Bureau’s ZIP areas are close to postal ZIP codes but not identical. Where the map has no match, we use the ZIP codes that systems reported to EPA’s PFAS survey. We leave out reported ZIP codes far from a system’s mapped area, because some lists include customers’ mailing addresses. We matched a few ZIP codes by hand, using information published by the supplier or its state. Some ZIP codes have no match at all.
                  </p>
                </Prose>
              </section>

              {/* 02 — Data sourcing & freshness */}
              <section id="data" aria-labelledby="data-h" className="scroll-mt-24">
                <SectionHeading
                  eyebrow={<StepLabel n="02">Data sourcing</StepLabel>}
                  id="data-h"
                  title="Where the contaminant data comes from"
                  lede={`Each system page shows EPA’s own records. The current files cover reports made to EPA through ${monthYear(EPA_DATA.sdwisThrough)}, and we downloaded them on ${formatDate(EPA_DATA.retrieved)}.`}
                />

                <div className="mt-8 grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
                  <Prose>
                    <p id="official-water-records">
                      Consult the EPA Safe Drinking Water Information System (SDWIS),
                      your state regulator, or your utility for monitoring and compliance records.
                      Check each record&rsquo;s system ID, sample date, testing agency, units,
                      and applicable regulatory threshold. Lead and copper use action levels
                      for system-level 90th-percentile tap monitoring under the <a href="https://www.epa.gov/dwreginfo/lead-and-copper-rule">EPA Lead and Copper Rule</a>.
                    </p>
                    <h3>How to read the records</h3>
                    <ul>
                      <li><strong>Lead:</strong> we show the 90th percentile for each monitoring period since {monthYear(EPA_DATA.violationsFrom)}, up to eight periods. If EPA lists several results for a period, we show the highest.</li>
                      <li><strong>Copper:</strong> since {monthYear(EPA_DATA.violationsFrom)}, EPA’s file lists only results above the action level. A system without a copper result may have tested below it.</li>
                      <li><strong>Violations:</strong> we list health-based violations since {monthYear(EPA_DATA.violationsFrom)}, plus older ones still open. States report them to EPA, sometimes late.</li>
                      <li><strong>PFAS:</strong> these are survey results, not compliance findings. We average each sampling location and count results below the reporting level as zero, as EPA does.</li>
                      <li><strong>Unusual values:</strong> we flag lead above 500 ppb and copper above 13 mg/L as possible entry errors.</li>
                    </ul>
                    <p>A missing result doesn’t mean a contaminant is absent. We leave out private wells and systems that aren’t community water systems, such as those at some schools and workplaces.</p>
                  </Prose>

                  <div className="flex flex-col gap-4">
                    <Card className="p-6">
                      <h3 className="text-title-2 text-ink-900 dark:text-white">
                        EPA files at a glance
                      </h3>
                      <dl className="mt-4 space-y-4">
                        <div className="flex items-baseline justify-between gap-4">
                          <dt className="text-sm text-ink-600 dark:text-ink-300">
                            Reported through
                          </dt>
                          <dd className="text-right text-sm font-medium text-ink-900 dark:text-white">
                            {formatDate(EPA_DATA.sdwisThrough)}
                          </dd>
                        </div>
                        <div className="flex items-baseline justify-between gap-4">
                          <dt className="text-sm text-ink-600 dark:text-ink-300">
                            Systems with lead results
                          </dt>
                          <dd className="text-right text-sm font-medium text-ink-900 dark:text-white">
                            {EPA_DATA.counts.withLead.toLocaleString("en-US")}
                          </dd>
                        </div>
                        <div className="flex items-baseline justify-between gap-4">
                          <dt className="text-sm text-ink-600 dark:text-ink-300">
                            Systems with PFAS results
                          </dt>
                          <dd className="text-right text-sm font-medium text-ink-900 dark:text-white">
                            {EPA_DATA.counts.withPfas.toLocaleString("en-US")}
                          </dd>
                        </div>
                      </dl>
                      <ul className="mt-5 space-y-2 border-t border-hairline pt-4 text-sm">
                        {EPA_DATA.sources.map(({ title, url }) => (
                          <li key={url}><a href={url} className="font-medium underline underline-offset-4">{title}</a></li>
                        ))}
                      </ul>
                    </Card>
                    <Card className="p-6">
                      <p className="text-sm leading-relaxed text-ink-600 dark:text-ink-300">
                        Utility data is aggregated at the water-system level. It
                        cannot see the plumbing inside your home — a legacy lead
                        service line, for example. Where that limitation matters,
                        we say so and point to a point-of-use lab test.
                      </p>
                    </Card>
                  </div>
                </div>
              </section>

              {/* 03 — Filter claims */}
              <section
                id="matching"
                aria-labelledby="matching-h"
                className="scroll-mt-24"
              >
                <SectionHeading
                  eyebrow={<StepLabel n="03">Filter claims</StepLabel>}
                  id="matching-h"
                  title="How to verify a filter claim"
                  lede="We list models for reference and withhold recommendations while certifications are under review."
                />

                <Prose className="mt-6">
                  <p>Start with the certifier named on the label. Find the exact system and replacement cartridge in its current directory. Check the named contaminant, capacity, operating conditions and replacement interval.</p>
                  <p>A laboratory test report or a standard number by itself cannot establish an active certification for that combination. If the documents disagree, confirm the listing with the certifier before relying on the claim.</p>
                  <p><a href="/registry">Read the guide to filter standards and lead reduction</a></p>
                </Prose>
              </section>

              {/* 04 — Data & licensing */}
              <section
                id="sources"
                aria-labelledby="sources-h"
                className="scroll-mt-24"
              >
                <SectionHeading
                  eyebrow={<StepLabel n="04">Data &amp; licensing</StepLabel>}
                  id="sources-h"
                  title="The sources behind every report"
                  lede="We build on public, auditable data and open standards. Here is exactly what powers the product and how each source is licensed."
                />

                <ul className="mt-10 grid gap-4 md:grid-cols-2">
                  {SOURCES.map((src) => (
                    <Card as="li" key={src.name} className="flex flex-col p-6">
                      <h3 className="text-title-2 text-ink-900 dark:text-white">
                        {src.name}
                      </h3>
                      <p className="mt-3 flex-1 text-sm leading-relaxed text-ink-600 dark:text-ink-300">
                        {src.role}
                      </p>
                      <div className="mt-5">
                        <Badge tone={src.tone}>{src.license}</Badge>
                      </div>
                    </Card>
                  ))}
                </ul>

                <p className="mt-8 max-w-2xl text-sm leading-relaxed text-ink-500 dark:text-ink-400">
                  EPA’s files can lag behind a supplier’s own notices. Check with the supplier or regulator for anything current.
                </p>
              </section>
            </div>
          </div>
        </Container>
      </Section>
    </>
  );
}
