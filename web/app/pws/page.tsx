import { SITE_NAME } from "@/lib/site";
import type { Metadata } from "next";
import Link from "next/link";
import {
  Badge,
  Button,
  Card,
  Container,
  Eyebrow,
  Pill,
  Section,
  SectionHeading,
} from "@/components/ui";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { EPA_DATA } from "@/lib/epa-dataset";
import { formatDate } from "@/lib/format";
import { PUBLIC_WATER_SYSTEMS } from "@/lib/public-water-systems";
import { DISCLAIMER_PLUMBING } from "@/lib/constants";

const TITLE = "Water Systems Directory";
const DESCRIPTION =
  "Find a community water system and see its lead results, violations and PFAS survey results from EPA’s records.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/pws" },
  openGraph: {
    title: `${TITLE} · ${SITE_NAME}`,
    description: DESCRIPTION,
    url: "/pws",
    type: "website",
  },
};

function SystemCard({ entry }: { entry: (typeof PUBLIC_WATER_SYSTEMS)[number] }) {
  return (
    <Card as="li" interactive className="overflow-hidden">
      <Link
        href={`/pws/${entry.pwsid}`}
        className="flex h-full flex-col p-6 no-underline"
      >
        <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
          <h3 className="text-title-2 text-ink-900 dark:text-white">{entry.name}</h3>
          <Pill tone="ink">{entry.pwsid}</Pill>
        </div>

        <p className="mt-2 text-sm text-ink-600 dark:text-ink-300">
          {entry.state}
        </p>
        <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-hairline pt-4">
          <Badge tone="ink">EPA records</Badge>
        </div>
        <span className="mt-4 text-sm font-semibold text-brand-700 dark:text-brand-200">
          View records
          <span aria-hidden="true"> →</span>
        </span>
      </Link>
    </Card>
  );
}

export default function PwsIndexPage() {
  return (
    <>
      <Section tone="sunken" density="default" className="pb-12">
        <Container>
          <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Water systems" }]} />

          <div className="mt-6 max-w-3xl animate-fade-up">
            <Eyebrow>Directory</Eyebrow>
            <h1 className="text-display-2">Water systems</h1>
            <p className="mt-5 text-lede text-ink-600 dark:text-ink-300">
              See what EPA’s records list for {EPA_DATA.counts.systems.toLocaleString("en-US")} active community water systems. Search by ZIP code, or open a system’s page if you know its ID.
            </p>
            <h2 className="mt-6 text-title-2">Which water report covers my home?</h2>
            <p className="mt-3 text-base leading-relaxed text-ink-600 dark:text-ink-300">
              Your mailing city and ZIP code can point to several water suppliers. Check the drinking water provider on your water bill. If you rent and a landlord pays the bill, ask the building manager for the supplier’s name and public water system ID.
            </p>
            <p className="mt-3 text-base leading-relaxed text-ink-600 dark:text-ink-300">
              Match the supplier and reporting year to the annual Consumer Confidence Report. If you still have more than one possible match, call the utility to confirm service.
            </p>
            <p className="mt-4 flex flex-wrap gap-4 text-sm font-semibold">
              <a className="underline underline-offset-4" href="https://www.epa.gov/ccr/ccr-information-consumers">Find a report through EPA</a>
              <a className="underline underline-offset-4" href="https://www.cdc.gov/drinking-water/about/how-to-read-drinking-water-quality-reports.html">CDC guidance for renters</a>
            </p>
          </div>

          <div className="mt-8 flex flex-wrap gap-3">
            <Button href="/" variant="primary" size="md">
              Look up your ZIP code
            </Button>
            <Button href="/contaminants" variant="secondary" size="md">
              Contaminant glossary
            </Button>
          </div>
        </Container>
      </Section>

      <Section id="systems" density="default">
        <Container>
          <SectionHeading
            id="systems-heading"
            eyebrow="Examples"
            title="Two systems to start with"
            lede={`Lead and copper, violations and PFAS survey results, from EPA files we downloaded on ${formatDate(EPA_DATA.retrieved)}.`}
          />

          <ul className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {PUBLIC_WATER_SYSTEMS.map((entry) => (
              <SystemCard key={entry.pwsid} entry={entry} />
            ))}
          </ul>
        </Container>
      </Section>

      <Section tone="sunken" density="tight">
        <Container>
          <Card className="p-6">
            <h2 className="text-title-2">What this directory does not cover</h2>
            <p className="mt-3 max-w-3xl text-sm leading-relaxed text-ink-600 dark:text-ink-300">
              {DISCLAIMER_PLUMBING}
            </p>
            <div className="mt-4">
              <Button href="/methodology" variant="ghost" size="sm">
                How we source this data
                <span aria-hidden="true">→</span>
              </Button>
            </div>
          </Card>
        </Container>
      </Section>
    </>
  );
}
