import type { Metadata } from "next";
import Link from "next/link";
import { Badge, Button, Card, Container, Eyebrow, Section } from "@/components/ui";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { SITE_NAME, SITE_URL } from "@/lib/site";

const PAGE_PATH = "/standards/nsf-42-vs-53-vs-58-vs-372";
const PAGE_TITLE = "NSF/ANSI 42 vs. 53 vs. 58 vs. 372 (and 401): Lead Water Filter Standards";
const PAGE_DESCRIPTION =
  "Compare NSF/ANSI 42, 372, 53, 58, and 401 drinking water filter certifications for dissolved and particulate lead reduction alongside the EPA LCRI 0.010 mg/L Lead Action Level.";

export const metadata: Metadata = {
  title: PAGE_TITLE,
  description: PAGE_DESCRIPTION,
  alternates: { canonical: PAGE_PATH },
  openGraph: {
    title: `${PAGE_TITLE} · ${SITE_NAME}`,
    description: PAGE_DESCRIPTION,
    type: "article",
    url: PAGE_PATH,
  },
};

const MATRIX_ROWS = [
  {
    standard: "NSF/ANSI 42",
    scope: "Aesthetic effects: chlorine, taste, odor, and nominal particulate Class I–VI",
    leadStatus: "No health-effects lead claim (Class I verifies 0.5–1 µm particulate capture)",
    technology: "Activated carbon block or granular activated carbon",
    verification: "Certifier directory + Class I particulate listing",
  },
  {
    standard: "NSF/ANSI 372",
    scope: "Lead-free wetted plumbing and housing material content (<= 0.25% weighted average)",
    leadStatus: "Material compliance only — does not filter or reduce lead in tap water",
    technology: "Any wetted filter housing, faucet, valve, or media container",
    verification: "Lead-free wetted material certification mark",
  },
  {
    standard: "NSF/ANSI 53",
    scope: "Health-effects contaminant reduction: dissolved & particulate lead, cysts, VOCs, PFAS",
    leadStatus: "Certified for lead reduction when lead is explicitly listed for model + cartridge",
    technology: "Specialty activated carbon block, ion exchange, adsorption media",
    verification: "NSF, WQA, or IAPMO directory listing specifying lead",
  },
  {
    standard: "NSF/ANSI 58",
    scope: "Reverse osmosis health-effects reduction: lead (optional), arsenic, nitrate, PFAS",
    leadStatus: "Certified for lead reduction only when optional lead claim appears in listing",
    technology: "Point-of-use reverse osmosis membrane with pre/post carbon stages",
    verification: "NSF, WQA, or IAPMO RO listing specifying lead",
  },
  {
    standard: "NSF/ANSI 401",
    scope: "Emerging/incidental contaminants: select pharmaceuticals, herbicides, BPA, trace chemicals",
    leadStatus: "Not a lead reduction standard (emerging trace compounds only)",
    technology: "Advanced carbon block, ion exchange, or reverse osmosis",
    verification: "Certifier directory emerging-compound listing",
  },
];

const KEY_FACTS = [
  {
    label: "EPA Lead Filter Selection Criteria",
    text: "EPA advises selecting pitchers or point-of-use filters certified to reduce lead to 5 ppb or less under NSF/ANSI 53 alongside NSF/ANSI 42 Class I particulate reduction.",
    sourceLabel: "EPA Consumer Lead Filter Tool",
    href: "https://www.epa.gov/water-research/consumer-tool-identifying-point-use-and-pitcher-filters-certified-reduce-lead",
  },
  {
    label: "EPA LCRI 0.010 mg/L Action Level",
    text: "EPA lowers the 90th-percentile Lead Action Level to 0.010 mg/L (10 ppb) effective November 1, 2027, paired with a 0 mg/L MCLG rather than a numeric federal MCL.",
    sourceLabel: "EPA Lead and Copper Rule Improvements",
    href: "https://www.epa.gov/ground-water-and-drinking-water/lead-and-copper-rule-improvements",
  },
  {
    label: "Optional Lead Claim on RO Systems",
    text: "NSF/ANSI 58 covers reverse osmosis systems, where lead reduction is an optional test claim that must appear explicitly on the product listing.",
    sourceLabel: "NSF/ANSI 58 Reverse Osmosis Guide",
    href: "https://www.nsf.org/gb/en/knowledge-library/nsf-ansi-58-reverse-osmosis-drinking-water-treatment-systems",
  },
  {
    label: "Exact Model & Cartridge Matching",
    text: "Active certification applies only to the exact housing model and replacement cartridge verified in the accredited certifier directory.",
    sourceLabel: "NSF Certified DWTU Directory",
    href: "https://info.nsf.org/Certified/DWTU/",
  },
];

const pageJsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Article",
      "@id": `${SITE_URL}${PAGE_PATH}#article`,
      headline: PAGE_TITLE,
      description: PAGE_DESCRIPTION,
      datePublished: "2026-12-13",
      dateModified: "2026-12-13",
      mainEntityOfPage: `${SITE_URL}${PAGE_PATH}`,
      isPartOf: { "@id": `${SITE_URL}/#website` },
      author: { "@id": `${SITE_URL}/#organization` },
      publisher: { "@id": `${SITE_URL}/#organization` },
      citation: KEY_FACTS.map((fact) => fact.href),
      isBasedOn: KEY_FACTS.map((fact) => fact.href),
    },
    {
      "@type": "FAQPage",
      "@id": `${SITE_URL}${PAGE_PATH}#faq`,
      isPartOf: { "@id": `${SITE_URL}/#website` },
      mainEntity: [
        {
          "@type": "Question",
          name: "Does an NSF/ANSI 42 water filter certify lead reduction?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "No. NSF/ANSI 42 certifies aesthetic chlorine, taste, odor, and particulate reduction only. For lead removal, look for explicit NSF/ANSI 53 or NSF/ANSI 58 lead reduction certification, ideally paired with NSF/ANSI 42 Class I particulate reduction.",
          },
        },
        {
          "@type": "Question",
          name: "Does NSF/ANSI 372 mean a filter removes lead from drinking water?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "No. NSF/ANSI 372 certifies only that the wetted materials used to manufacture a filter or plumbing fixture contain no more than 0.25 percent weighted average lead. It does not test whether the filter removes lead from tap water.",
          },
        },
        {
          "@type": "Question",
          name: "What is the difference between NSF/ANSI 53 and NSF/ANSI 58 for lead?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "NSF/ANSI 53 certifies point-of-use media filters (such as pitchers, faucet mounts, and under-sink carbon blocks) for specific health contaminants including dissolved and particulate lead. NSF/ANSI 58 certifies reverse osmosis systems, where lead reduction is an optional claim that must be explicitly listed.",
          },
        },
        {
          "@type": "Question",
          name: "What is the EPA LCRI lead action level in drinking water?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Under the EPA Lead and Copper Rule Improvements (LCRI), the federal 90th-percentile Lead Action Level drops from 0.015 mg/L (15 ppb) to 0.010 mg/L (10 ppb) effective November 1, 2027, alongside a 0 mg/L Maximum Contaminant Level Goal (MCLG) rather than a numeric federal MCL.",
          },
        },
      ],
    },
  ],
};

export default function NsfStandardsComparisonPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(pageJsonLd) }}
      />
      <article id="nsf-42-vs-53-vs-58-vs-372">
        <header className="bg-hero bg-grid border-b border-hairline py-10 sm:py-14">
          <Container>
            <Breadcrumbs
              items={[
                { label: "Home", href: "/" },
                { label: "Filter Registry", href: "/registry" },
                { label: "NSF/ANSI 42 vs. 53 vs. 58 vs. 372" },
              ]}
            />

            <div className="mt-6 max-w-4xl">
              <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-ink-600 dark:text-ink-300">
                <Badge tone="brand">NSF/ANSI Standards Guide</Badge>
                <span>
                  Last updated:{" "}
                  <time dateTime="2026-12-13" className="font-mono font-semibold text-ink-900 dark:text-white">
                    2026-12-13
                  </time>
                </span>
                <span aria-hidden="true" className="text-ink-300 dark:text-ink-600">
                  ·
                </span>
                <span>
                  Aligned with EPA LCRI 0.010 mg/L (10 ppb) Lead Action Level and EPA Consumer Lead Filter Tool criteria.
                </span>
              </div>

              <h1 className="mt-4 text-display-2 text-ink-900 dark:text-white">
                NSF/ANSI 42 vs. 53 vs. 58 vs. 372 (and 401): Lead Water Filter Standards
              </h1>

              <p className="aeo-bluf mt-5 max-w-3xl text-base leading-relaxed text-ink-700 dark:text-ink-200">
                Only drinking water filters certified under NSF/ANSI 53 or NSF/ANSI 58 with an explicit lead reduction listing are verified to remove lead at the tap. NSF/ANSI 42 certifies aesthetic chlorine, taste, odor, and particulate reduction without testing health-effects lead removal. NSF/ANSI 372 verifies lead-free wetted hardware materials only, while NSF/ANSI 401 covers trace emerging compounds such as pharmaceuticals. Confirm both the exact filter housing model and replacement cartridge in an accredited public directory before relying on any lead reduction claim.
              </p>

              <aside aria-label="Key facts" className="aeo-key-facts mt-6">
                <Card className="p-5 sm:p-6">
                  <h2 className="text-sm font-semibold uppercase tracking-wide text-brand-700 dark:text-brand-300">
                    Key facts
                  </h2>
                  <ul className="mt-4 grid gap-4 md:grid-cols-2">
                    {KEY_FACTS.map((fact) => (
                      <li key={fact.label} className="text-sm leading-relaxed text-ink-700 dark:text-ink-200">
                        <strong className="font-semibold text-ink-900 dark:text-white">
                          {fact.label}:
                        </strong>{" "}
                        {fact.text}{" "}
                        <a
                          href={fact.href}
                          className="font-medium text-brand-700 underline underline-offset-4 dark:text-brand-300"
                        >
                          {fact.sourceLabel}
                        </a>
                        .
                      </li>
                    ))}
                  </ul>
                </Card>
              </aside>
            </div>
          </Container>
        </header>

        <Section id="nsf-standards-comparison-matrix" tone="base">
          <Container>
            <div className="max-w-3xl">
              <Eyebrow>Side-by-side matrix</Eyebrow>
              <h2 className="text-title-1 text-ink-900 dark:text-white">
                How NSF/ANSI 42, 372, 53, 58, and 401 compare for lead reduction
              </h2>
              <p className="mt-4 text-base leading-relaxed text-ink-700 dark:text-ink-200">
                Each NSF/ANSI drinking water treatment standard tests a distinct safety or filtration boundary, so a single standard number on product packaging never guarantees lead removal by itself. NSF/ANSI 53 and NSF/ANSI 58 are the two health-effects filtration standards that can certify dissolved and particulate lead reduction when lead is specifically listed for the model and cartridge. NSF/ANSI 42 covers aesthetic qualities and particulate classes, NSF/ANSI 372 covers lead-free wetted materials, and NSF/ANSI 401 targets incidental trace contaminants.
              </p>
            </div>

            <div
              tabIndex={0}
              role="region"
              aria-label="Comparison of NSF/ANSI 42, 372, 53, 58, and 401 water filter standards"
              className="mt-8 overflow-x-auto rounded-2xl bg-surface-raised shadow-card ring-1 ring-ink-900/[0.055] dark:ring-white/10"
            >
              <table className="w-full min-w-[44rem] border-collapse text-left text-sm">
                <caption className="border-b border-hairline bg-surface-sunken px-5 py-3 text-left text-xs font-semibold text-ink-700 dark:text-ink-200">
                  Comparison of NSF/ANSI 42, 372, 53, 58, and 401 water filter standards by certified scope, lead reduction status, technology, and directory verification
                </caption>
                <thead>
                  <tr className="border-b border-hairline bg-surface-sunken text-ink-700 dark:text-ink-200">
                    <th scope="col" className="px-5 py-3.5 font-semibold">Standard</th>
                    <th scope="col" className="px-5 py-3.5 font-semibold">Certified Contaminant Scope</th>
                    <th scope="col" className="px-5 py-3.5 font-semibold">Lead Reduction Status</th>
                    <th scope="col" className="px-5 py-3.5 font-semibold">Filtration Technology</th>
                    <th scope="col" className="px-5 py-3.5 font-semibold">Verification Mark</th>
                  </tr>
                </thead>
                <tbody>
                  {MATRIX_ROWS.map((row) => (
                    <tr key={row.standard} className="border-b border-hairline align-top last:border-0">
                      <th scope="row" className="whitespace-nowrap px-5 py-4 font-mono font-semibold text-ink-900 dark:text-white">
                        {row.standard}
                      </th>
                      <td className="px-5 py-4 text-ink-700 dark:text-ink-200">{row.scope}</td>
                      <td className="px-5 py-4 text-ink-700 dark:text-ink-200">{row.leadStatus}</td>
                      <td className="px-5 py-4 text-ink-600 dark:text-ink-300">{row.technology}</td>
                      <td className="px-5 py-4 text-ink-600 dark:text-ink-300">{row.verification}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Container>
        </Section>

        <Section id="nsf-42-and-372-lead-misconceptions" tone="sunken">
          <Container>
            <div className="max-w-3xl">
              <Eyebrow>Common label traps</Eyebrow>
              <h2 className="text-title-1 text-ink-900 dark:text-white">
                Why NSF/ANSI 42 and NSF/ANSI 372 do not prove lead filtration
              </h2>
              <p className="mt-4 text-base leading-relaxed text-ink-700 dark:text-ink-200">
                Shoppers frequently mistake NSF/ANSI 42 and NSF/ANSI 372 badges for certified lead filtration because both labels appear prominently on standard pitchers and refrigerator cartridges. NSF/ANSI 42 certifies aesthetic improvements—chlorine taste, odor, and particulate size classes—without testing whether the filter reduces dissolved lead. NSF/ANSI 372 tests only the wetted plumbing and plastic components to confirm a weighted average lead content of 0.25 percent or less, ensuring the housing itself does not leach lead rather than proving water treatment performance.
              </p>
            </div>

            <div className="mt-8 grid gap-6 md:grid-cols-2">
              <Card className="p-6">
                <Badge tone="ink">Aesthetic &amp; particulate</Badge>
                <h3 className="mt-3 text-title-2 text-ink-900 dark:text-white">
                  NSF/ANSI 42 and Class I particulate role
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-600 dark:text-ink-300">
                  While NSF/ANSI 42 alone does not establish lead removal, EPA&rsquo;s lead filter guidance recommends pairing an NSF/ANSI 53 lead claim with NSF/ANSI 42 Class I particulate reduction (0.5 to under 1 micron) to capture fine particulate lead flakes dislodged from older pipes.
                </p>
              </Card>

              <Card className="p-6">
                <Badge tone="ink">Lead-free hardware</Badge>
                <h3 className="mt-3 text-title-2 text-ink-900 dark:text-white">
                  NSF/ANSI 372 wetted material compliance
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-600 dark:text-ink-300">
                  Under federal Safe Drinking Water Act lead-free plumbing rules, NSF/ANSI 372 confirms that brass fittings, valves, and housings touching drinking water meet low-lead manufacturing tolerances. A separate NSF/ANSI 53 or 58 claim is still required to verify contaminant removal.
                </p>
              </Card>
            </div>
          </Container>
        </Section>

        <Section id="nsf-53-vs-58-vs-401-lead-and-contaminants" tone="base">
          <Container>
            <div className="max-w-3xl">
              <Eyebrow>Health-effects certifications</Eyebrow>
              <h2 className="text-title-1 text-ink-900 dark:text-white">
                Choosing between NSF/ANSI 53, NSF/ANSI 58, and NSF/ANSI 401
              </h2>
              <p className="mt-4 text-base leading-relaxed text-ink-700 dark:text-ink-200">
                NSF/ANSI 53 and NSF/ANSI 58 both certify health-effects contaminant reduction, but they apply to different filtration architectures and optional test menus. NSF/ANSI 53 covers adsorptive media systems—including pitchers, faucet-mounted filters, and under-sink carbon blocks—tested specifically for named contaminants such as dissolved and particulate lead, cysts, VOCs, and select PFAS. NSF/ANSI 58 covers point-of-use reverse osmosis systems capable of removing dissolved inorganics like arsenic and nitrate, where lead reduction is optional and must be confirmed in the directory.
              </p>
            </div>

            <div className="mt-8 grid gap-5 md:grid-cols-3">
              <Card className="p-6">
                <Badge tone="brand">NSF/ANSI 53</Badge>
                <h3 className="mt-3 text-title-2 text-ink-900 dark:text-white">
                  Point-of-use media lead reduction
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-600 dark:text-ink-300">
                  Tests both dissolved (soluble) and particulate lead across rated gallon capacity. Verify the exact replacement cartridge code and change interval in the certifier&rsquo;s listing.
                </p>
              </Card>

              <Card className="p-6">
                <Badge tone="verdant">NSF/ANSI 58</Badge>
                <h3 className="mt-3 text-title-2 text-ink-900 dark:text-white">
                  Reverse osmosis systems
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-600 dark:text-ink-300">
                  Ideal when utility or lab results also show arsenic, nitrate, hexavalent chromium, or PFAS. Confirm that lead reduction is explicitly checked under the system&rsquo;s{" "}
                  <a
                    href="https://www.nsf.org/gb/en/knowledge-library/nsf-ansi-58-reverse-osmosis-drinking-water-treatment-systems"
                    className="font-medium text-brand-700 underline underline-offset-4 dark:text-brand-300"
                  >
                    NSF/ANSI 58 listing
                  </a>
                  .
                </p>
              </Card>

              <Card className="p-6">
                <Badge tone="ink">NSF/ANSI 401</Badge>
                <h3 className="mt-3 text-title-2 text-ink-900 dark:text-white">
                  Emerging trace contaminants
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-ink-600 dark:text-ink-300">
                  Covers up to 15 incidental compounds such as atenolol, ibuprofen, bisphenol A, and trace herbicides. NSF/ANSI 401 supplements—but never replaces—NSF/ANSI 53 or 58 for lead.
                </p>
              </Card>
            </div>
          </Container>
        </Section>

        <Section id="epa-lcri-and-filter-selection-decision" tone="sunken">
          <Container>
            <div className="max-w-3xl">
              <Eyebrow>Decision framework</Eyebrow>
              <h2 className="text-title-1 text-ink-900 dark:text-white">
                Connecting EPA LCRI lead rules to your household filter check
              </h2>
              <p className="mt-4 text-base leading-relaxed text-ink-700 dark:text-ink-200">
                Because lead enters tap water primarily through service lines and household plumbing after water leaves the treatment plant, the EPA Lead and Copper Rule Improvements (LCRI) enforces a 0.010 mg/L (10 ppb) 90th-percentile Lead Action Level beginning November 1, 2027 alongside a 0 mg/L MCLG rather than a numeric federal MCL. Even when a utility meets its system-wide 90th-percentile benchmark, individual taps can test higher, making official directory verification and household tap testing essential before selecting filtration hardware.
              </p>
            </div>

            <Card className="mt-8 p-6 sm:p-7">
              <h3 className="text-title-2 text-ink-900 dark:text-white">
                When to use TapToGlass vs. official EPA and certifier tools
              </h3>
              <ul className="mt-4 space-y-3 text-sm leading-relaxed text-ink-700 dark:text-ink-200">
                <li>
                  <strong className="font-semibold text-ink-900 dark:text-white">
                    Use TapToGlass.com if
                  </strong>{" "}
                  you want an instant, zero-account ZIP lookup to identify candidate water suppliers and their EPA records, understand the EPA LCRI 0.010 mg/L (10 ppb) 90th-percentile Lead Action Level, and compare NSF/ANSI 42, 372, 53, 58, and 401 scopes in one place.
                </li>
                <li>
                  <strong className="font-semibold text-ink-900 dark:text-white">
                    Use the official{" "}
                    <a
                      href="https://www.epa.gov/water-research/consumer-tool-identifying-point-use-and-pitcher-filters-certified-reduce-lead"
                      className="text-brand-700 underline underline-offset-4 dark:text-brand-300"
                    >
                      EPA Consumer Lead Filter Tool
                    </a>{" "}
                    and accredited certifier directories (NSF, WQA, IAPMO) if
                  </strong>{" "}
                  you are ready to confirm an active lead reduction listing for a specific filter model and replacement cartridge before purchasing.
                </li>
                <li>
                  <strong className="font-semibold text-ink-900 dark:text-white">
                    Contact your utility or a state-certified laboratory if
                  </strong>{" "}
                  you want measured lead concentrations from your own kitchen faucet or suspect a lead service line.
                </li>
              </ul>

              <div className="mt-6 flex flex-wrap gap-3">
                <Button href="/#lookup" variant="primary">
                  Look up your ZIP code
                </Button>
                <Button
                  href="https://www.epa.gov/water-research/consumer-tool-identifying-point-use-and-pitcher-filters-certified-reduce-lead"
                  external
                  variant="secondary"
                >
                  Open EPA Consumer Lead Filter Tool
                </Button>
                <Link
                  href="/contaminants/PB90"
                  className="inline-flex items-center px-3 py-2 text-sm font-semibold text-brand-700 underline underline-offset-4 hover:text-brand-800 dark:text-brand-300"
                >
                  Lead (PB90) regulatory reference
                </Link>
              </div>
            </Card>
          </Container>
        </Section>
      </article>
    </>
  );
}
