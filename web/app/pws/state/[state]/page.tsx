import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SystemSearch } from "@/components/records/SystemSearch";
import { SystemTable } from "@/components/records/SystemTable";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { Card, Container, Eyebrow, Section, Stat } from "@/components/ui";
import { EPA_DATA } from "@/lib/epa-dataset";
import { LARGE_SYSTEM, stateSummary } from "@/lib/epa-directory";
import { monthYear, ppb } from "@/lib/epa-labels";
import { formatDate } from "@/lib/format";
import { LEAD_ACTION_LEVEL, LEAD_ACTION_LEVEL_2027, PFAS_COMPLIANCE_DATE } from "@/lib/regulatory-reference";
import { SITE_NAME } from "@/lib/site";
import { STATE_BY_SLUG, STATES } from "@/lib/us-states";

export const dynamicParams = false;

export function generateStaticParams() {
  return STATES.map(({ slug }) => ({ state: slug }));
}

type Props = { params: Promise<{ state: string }> };
const n = (value: number) => value.toLocaleString("en-US");
const LINK = "font-medium text-brand-700 underline underline-offset-4 dark:text-brand-300";

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const state = STATE_BY_SLUG.get((await params).state);
  if (!state) return { title: "State not found", robots: { index: false, follow: true } };
  const { total } = await stateSummary(state.code);
  const title = `${state.name} Water Systems: Lead, PFAS and Violations`;
  const description = `EPA records for ${n(total)} active community water systems in ${state.name}: lead results, open health-based violations and PFAS survey results.`;
  const url = `/pws/state/${state.slug}`;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { title: `${title} · ${SITE_NAME}`, description, url, type: "website" },
  };
}

export default async function StatePage({ params }: Props) {
  const state = STATE_BY_SLUG.get((await params).state);
  if (!state) notFound();
  const summary = await stateSummary(state.code);
  const above = summary.leadAbove(LEAD_ACTION_LEVEL);
  const above2027 = summary.leadAbove(LEAD_ACTION_LEVEL_2027);
  const listed = summary.listed.length;
  const all = listed === summary.total;
  return (
    <>
      <Section tone="sunken" density="default" className="pb-12">
        <Container>
          <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Water systems", href: "/pws" }, { label: state.name }]} />
          <div className="mt-6 max-w-3xl">
            <Eyebrow>Water systems by state</Eyebrow>
            <h1 className="text-display-2">{state.name} water systems</h1>
            <p data-aeo-answer="true" className="mt-5 text-lede text-ink-600 dark:text-ink-300">
              EPA lists {n(summary.total)} active community water system{summary.total === 1 ? "" : "s"} here. {n(summary.large)} of them serve{summary.large === 1 ? "s" : ""} more than {n(LARGE_SYSTEM)} people, with lead, violation, and PFAS survey records below.
            </p>
          </div>
          <div className="mt-8 grid gap-6 sm:grid-cols-3">
            <Card className="p-6">
              <Stat value={n(above)} label={`Latest lead result above ${ppb(LEAD_ACTION_LEVEL)}`} sub={`Of ${n(summary.tested)} systems with a lead result`} />
            </Card>
            <Card className="p-6">
              <Stat value={n(summary.open)} label="With an open health-based violation" sub={`Of all ${n(summary.total)} systems`} />
            </Card>
            <Card className="p-6">
              <Stat value={n(summary.pfasAbove)} label="PFAS average above a 2024 limit" sub={`Of ${n(summary.surveyed)} systems with a survey average`} />
            </Card>
          </div>
          <div className="mt-6 max-w-3xl space-y-3 text-sm leading-relaxed text-ink-700 dark:text-ink-200">
            <p>
              Lead results are 90th percentiles: nine in ten taps sampled were at or below them. {n(above2027)} of these systems had a latest result above {ppb(LEAD_ACTION_LEVEL_2027)}, the action level that starts November 1, 2027.
            </p>
            <p>
              PFAS survey results are not violations. Systems have until {PFAS_COMPLIANCE_DATE} to meet the 2024 limits, and EPA has proposed changes to them. The survey covered systems serving 3,300 people or more and a sample of smaller ones.
            </p>
          </div>
        </Container>
      </Section>
      <Section id="systems" density="default">
        <Container>
          <h2 className="mb-6 text-title-1">
            {all ? "All systems, largest first" : summary.large >= listed ? `Systems serving more than ${n(LARGE_SYSTEM)} people` : `The ${listed} largest systems`}
          </h2>
          <SystemTable rows={summary.listed} label={`${state.name}: ${n(listed)} of ${n(summary.total)} systems, most people served first`} />
          <p className="mt-4 max-w-3xl text-sm leading-relaxed text-ink-600 dark:text-ink-300">
            Violations, lead and copper cover records reported to EPA through {monthYear(EPA_DATA.sdwisThrough)}. We downloaded the files on {formatDate(EPA_DATA.retrieved)}. A missing result doesn’t mean a contaminant is absent. <Link href="/methodology" className={LINK}>How we read these records</Link>
          </p>
          {all ? null : (
            <div className="mt-10">
              <p className="mb-4 max-w-2xl text-sm leading-relaxed text-ink-700 dark:text-ink-200">
                Looking for one of the {n(summary.total - listed)} smaller systems in {state.name}? Search for it by name, or <Link href="/#lookup" className={LINK}>use your ZIP code</Link>.
              </p>
              <SystemSearch />
            </div>
          )}
        </Container>
      </Section>
    </>
  );
}
