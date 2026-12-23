import { SITE_NAME } from "@/lib/site";
import type { Metadata } from "next";
import { PAID_OFFERS_ENABLED } from "@/lib/offers";
import { Container, Section, SectionHeading, Card, Eyebrow, Badge } from "@/components/ui";
import { Prose } from "@/components/institutional/Prose";
import {
  TableOfContents,
  type TocItem,
} from "@/components/institutional/TableOfContents";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import {
  DISCLAIMER_MEDICAL,
  DISCLAIMER_PLUMBING,
  DISCLAIMER_TIER3,
  DISCLAIMER_AFFILIATE,
} from "@/lib/constants";

export function generateMetadata(): Metadata {
  const title = "Legal & disclosures";
  const description =
    "TapToGlass disclosures in plain language: our medical, plumbing-limitation, and mapping-confidence disclaimers, our FTC affiliate disclosure, and short Terms and Privacy summaries.";
  return {
    title,
    description,
    alternates: { canonical: "/legal" },
    openGraph: {
      title: `${title} · ${SITE_NAME}`,
      description,
      type: "article",
      url: "/legal",
    },
  };
}

const TOC: TocItem[] = [
  { id: "who-runs-this-site", label: "Who runs this site" },
  { id: "medical", label: "01 · Medical" },
  { id: "plumbing", label: "02 · Plumbing limits" },
  { id: "mapping", label: "03 · Mapping confidence" },
  { id: "affiliate", label: "04 · Affiliate disclosure" },
  { id: "terms", label: "Terms of use" },
  { id: "privacy", label: "Privacy" },
];

type Disclosure = {
  id: string;
  n: string;
  heading: string;
  tone: "brand" | "verdant" | "caution" | "ink";
  badge: string;
  text: string;
  context: string;
};

const DISCLOSURES: Disclosure[] = [
  {
    id: "medical",
    n: "01",
    heading: "Medical disclaimer",
    tone: "brand",
    badge: "Not medical advice",
    text: DISCLAIMER_MEDICAL,
    context:
      "Consult your utility or local health department for current instructions and a health professional for medical questions.",
  },
  {
    id: "plumbing",
    n: "02",
    heading: "Plumbing-limitation disclaimer",
    tone: "brand",
    badge: "System-level data",
    text: DISCLAIMER_PLUMBING,
    context:
      "A utility report can cover a wide area. The plumbing at your building may affect your tap water.",
  },
  {
    id: "mapping",
    n: "03",
    heading: "Supplier lookup",
    tone: "caution",
    badge: "ZIP coverage",
    text: DISCLAIMER_TIER3,
    context:
      "Coverage varies. Only your utility can confirm service at your property.",
  },
  {
    id: "affiliate",
    n: "04",
    heading: "FTC affiliate disclosure",
    tone: "verdant",
    badge: PAID_OFFERS_ENABLED ? "Paid links disclosed" : "No paid links",
    text: DISCLAIMER_AFFILIATE,
    context: PAID_OFFERS_ENABLED
      ? "A notice identifies paid placements."
      : "The filter registry lists models for reference. We withhold reduction claims that lack a matching certification record.",
  },
];

function toneAccent(tone: Disclosure["tone"]): string {
  switch (tone) {
    case "brand":
      return "before:bg-brand-400";
    case "verdant":
      return "before:bg-verdant-400";
    case "caution":
      return "before:bg-caution-400";
    case "ink":
      return "before:bg-ink-400";
  }
}

export default function LegalPage() {
  return (
    <>
      {/* Hero */}
      <Section className="bg-hero bg-grid" density="tight">
        <Container>
          <Breadcrumbs
            items={[
              { label: "Home", href: "/" },
              { label: "Legal & disclosures" },
            ]}
          />
          <div className="mt-6 max-w-3xl animate-fade-up">
            <Eyebrow>Legal &amp; disclosures</Eyebrow>
            <h1 className="text-display-1 text-ink-900 dark:text-white">
              What we promise, and what we cannot
            </h1>
            <p className="mt-6 max-w-2xl text-lede text-ink-600 dark:text-ink-300">
              Transparency is part of the product, so our disclosures are written
              to be read — not buried. Each one below states the limit plainly and
              explains, in ordinary language, why it exists and what it means for
              you.
            </p>
          </div>
        </Container>
      </Section>

      <Section density="default">
        <Container>
          <div className="lg:grid lg:grid-cols-[16rem_1fr] lg:gap-12">
            <TableOfContents items={TOC} className="mb-10 lg:mb-0" />

            <div className="min-w-0 space-y-16 lg:space-y-24">
              {/* Operator */}
              <section
                id="who-runs-this-site"
                aria-labelledby="who-runs-this-site-h"
                className="scroll-mt-24"
              >
                <SectionHeading
                  id="who-runs-this-site-h"
                  title="Who runs this site"
                />
                <Prose className="mt-6">
                  <p>
                    Tap to Glass (taptoglass.com) is operated by Oak and Main
                    Developers LLC, 1223 Cleveland Ave, Suite 200, San Diego, CA
                    92103. Contact: admin@oakandmain.dev. This page is effective
                    November 12, 2026 and is governed by the laws of the State of
                    California.
                  </p>
                </Prose>
              </section>

              {/* Disclosures */}
              <section aria-labelledby="disclosures-h">
                <SectionHeading
                  eyebrow="Disclosures"
                  id="disclosures-h"
                  title="Disclaimers and disclosures"
                  lede="The four limits that govern everything we publish. Each is quoted verbatim, then explained in plain language."
                />

                <div className="mt-10 grid gap-6">
                  {DISCLOSURES.map((d) => (
                    <div key={d.id} id={d.id} className="scroll-mt-24">
                      <Card
                        as="article"
                        className={`relative overflow-hidden p-7 before:absolute before:inset-y-0 before:left-0 before:w-1 sm:p-8 ${toneAccent(
                          d.tone
                        )}`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div className="flex items-center gap-3">
                            <span className="font-mono text-sm font-semibold text-ink-500 dark:text-ink-400">
                              {d.n}
                            </span>
                            <h3 className="text-title-2 text-ink-900 dark:text-white">
                              {d.heading}
                            </h3>
                          </div>
                          <Badge tone={d.tone}>{d.badge}</Badge>
                        </div>

                        <blockquote className="mt-5 border-l-2 border-ink-200 pl-4 text-base leading-relaxed text-ink-800 dark:border-white/15 dark:text-ink-100">
                          {d.text}
                        </blockquote>

                        <p className="mt-5 max-w-prose text-sm leading-relaxed text-ink-600 dark:text-ink-300">
                          {d.context}
                        </p>
                      </Card>
                    </div>
                  ))}
                </div>
              </section>

              {/* Terms summary */}
              <section
                id="terms"
                aria-labelledby="terms-h"
                className="scroll-mt-24"
              >
                <SectionHeading
                  eyebrow="Terms of use"
                  id="terms-h"
                  title="In short"
                  lede="A plain-language summary. It describes how the service is meant to be used and does not replace formal terms."
                />
                <Prose className="mt-6">
                  <p>
                    TapToGlass links to public water records and explains how to check filter claims. It is provided <strong>as is</strong>, for
                    general information, and does not constitute professional,
                    legal, or medical advice.
                  </p>
                  <ul>
                    <li>
                      Use the service for personal, non-commercial research and
                      decision-making about water quality and filtration.
                    </li>
                    <li>
                      Verify anything consequential — especially a low-confidence
                      match — against your water bill and, where appropriate, a
                      laboratory test.
                    </li>
                    <li>
                      Data is sourced from third parties and public records; we
                      present it faithfully but cannot guarantee it is complete or
                      free of the source&rsquo;s own errors.
                    </li>
                  </ul>
                </Prose>
              </section>

              {/* Privacy summary */}
              <section
                id="privacy"
                aria-labelledby="privacy-h"
                className="scroll-mt-24"
              >
                <SectionHeading
                  eyebrow="Privacy"
                  id="privacy-h"
                  title="Anonymous by default"
                  lede="A plain-language summary of how we treat your data."
                />
                <Prose className="mt-6">
                  <p>
                    You can search by ZIP code without creating an account.
                  </p>
                  <ul>
                    <li>
                      <strong>Lookup.</strong> The form sends a five-digit ZIP code. Please leave out your street address.
                    </li>
                    <li>
                      <strong>System search.</strong> When you search for a water system by name, the words you type appear in that page’s address. Please don’t type personal details. The search page opens without the analytics tag.
                    </li>
                    <li>
                      <strong>Report privacy.</strong> A first-party cookie keeps the ZIP code for five minutes so the results page can open without a location in the URL. A new search replaces it. On a shared device, close the report and clear site data when finished.
                    </li>
                    <li>
                      <strong>Analytics and links.</strong> We use Google Analytics on public information pages. The report opens without the analytics tag. Other sites have their own privacy practices.
                    </li>
                  </ul>
                </Prose>
              </section>
            </div>
          </div>
        </Container>
      </Section>
    </>
  );
}
