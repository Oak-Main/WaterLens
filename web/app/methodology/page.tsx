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

export function generateMetadata(): Metadata {
  const title = "Methodology";
  const description =
    "How Tap to Glass uses the EPA ZIP registry, links to official water quality records, and explains filter claims.";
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
    role: "Public system identities and ZIP associations via the EPA ECHO Drinking Water System Search. SDWIS also provides official compliance records.",
    license: "US Government public domain",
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
              The lookup uses EPA ZIP records to identify possible water systems.
              The directory links to official records. The filter registry explains how to check a reduction claim.
            </p>
            <div className="mt-8 flex flex-wrap gap-2.5">
              <Badge tone="brand">EPA ZIP registry</Badge>
              <Badge tone="verdant">Official record links</Badge>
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
                  lede="The EPA ZIP registry provides potential water systems. Confirm your supplier on your water bill."
                />

                <Prose className="mt-6">
                  <p>
                    Our form sends only a five-digit ZIP code. EPA registry coverage varies, and more than one supplier may serve a ZIP. We list possible systems so you can confirm the name and ID with your utility or water bill.
                  </p>
                </Prose>
              </section>

              {/* 02 — Data sourcing & freshness */}
              <section id="data" aria-labelledby="data-h" className="scroll-mt-24">
                <SectionHeading
                  eyebrow={<StepLabel n="02">Data sourcing</StepLabel>}
                  id="data-h"
                  title="Where the contaminant data comes from"
                  lede="Tap to Glass provides utility identities and links to official water records. Verified measurements and violation records are currently unavailable here."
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
                  </Prose>

                  <div className="flex flex-col gap-4">
                    <Card className="p-6">
                      <h3 className="text-title-2 text-ink-900 dark:text-white">
                        Registry lookup at a glance
                      </h3>
                      <dl className="mt-4 space-y-4">
                        <div className="flex items-baseline justify-between gap-4">
                          <dt className="text-sm text-ink-600 dark:text-ink-300">
                            Primary source
                          </dt>
                          <dd className="text-right text-sm font-medium text-ink-900 dark:text-white">
                            EPA SDWIS
                          </dd>
                        </div>
                        <div className="flex items-baseline justify-between gap-4">
                          <dt className="text-sm text-ink-600 dark:text-ink-300">
                            Access
                          </dt>
                          <dd className="text-right text-sm font-medium text-ink-900 dark:text-white">
                            EPA ECHO Drinking Water System Search
                          </dd>
                        </div>
                      </dl>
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
                  The lookup uses EPA ZIP associations. Consult the supplier or regulator for compliance findings and current public notices.
                </p>
              </section>
            </div>
          </div>
        </Container>
      </Section>
    </>
  );
}
