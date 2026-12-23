import { SITE_NAME } from "@/lib/site";
import type { Metadata } from "next";
import Link from "next/link";
import {
  Button,
  Card,
  Container,
  Eyebrow,
  Section,
  SectionHeading,
} from "@/components/ui";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { SystemSearch } from "@/components/records/SystemSearch";
import { allSystems, EPA_DATA } from "@/lib/epa-dataset";
import { formatDate } from "@/lib/format";
import { STATES } from "@/lib/us-states";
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

export default async function PwsIndexPage() {
  const counts = new Map<string | null, number>();
  for (const [, , state] of await allSystems()) counts.set(state, (counts.get(state) ?? 0) + 1);
  const unlisted = counts.get(null) ?? 0;
  return (
    <>
      <Section tone="sunken" density="default" className="pb-12">
        <Container>
          <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Water systems" }]} />

          <div className="mt-6 max-w-3xl animate-fade-up">
            <Eyebrow>Directory</Eyebrow>
            <h1 className="text-display-2">Water systems</h1>
            <p className="mt-5 text-lede text-ink-600 dark:text-ink-300">
              See what EPA’s records list for {EPA_DATA.counts.systems.toLocaleString("en-US")} active community water systems. Search by name or ID, browse by state, or start with your ZIP code.
            </p>
            <div className="mt-8"><SystemSearch /></div>
            <h2 className="mt-10 text-title-2">Which water report covers my home?</h2>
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

          <div className="mt-6 flex flex-wrap gap-3">
            <Button href="/#lookup" variant="secondary" size="md">
              Look up your ZIP code
            </Button>
            <Button href="/contaminants" variant="ghost" size="md">
              Contaminant glossary
            </Button>
          </div>
        </Container>
      </Section>

      <Section id="states" density="default">
        <Container>
          <SectionHeading
            id="states-heading"
            eyebrow="Browse"
            title="Water systems by state"
            lede={`Each page counts what EPA’s records list and shows the state’s larger systems. Files downloaded on ${formatDate(EPA_DATA.retrieved)}.`}
          />
          <ul className="mt-10 grid grid-cols-2 gap-x-6 gap-y-1 md:grid-cols-3 lg:grid-cols-4">
            {STATES.map(({ code, name, slug }) => (
              <li key={code}>
                <Link href={`/pws/state/${slug}`} prefetch={false} className="flex flex-wrap items-baseline justify-between gap-x-3 border-b border-hairline py-3 text-sm">
                  <span className="font-semibold underline underline-offset-4">{name}</span>
                  <span className="tabular-nums text-ink-600 dark:text-ink-300">{(counts.get(code) ?? 0).toLocaleString("en-US")}</span>
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-6 max-w-3xl text-sm leading-relaxed text-ink-600 dark:text-ink-300">
            The number is how many active community water systems EPA lists there. EPA’s file gives no state for {unlisted.toLocaleString("en-US")} more, many of them tribal systems. You can find those by name or ID.
          </p>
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
