import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import AddressSearch from "@/components/AddressSearch";
import { SystemFacts, SystemRecords } from "@/components/records/SystemRecords";
import { Disclaimers } from "@/components/results/Disclaimers";
import { EmptyState } from "@/components/results/EmptyState";
import { ReportActions } from "@/components/results/ReportActions";
import { Card, Container, Section } from "@/components/ui";
import { runLookup, type ZipCandidate } from "@/lib/lookup";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Water report",
  description: "Check possible suppliers and their EPA drinking water records.",
  robots: { index: false, follow: false },
};

const LISTED = 8;

function Candidates({ items }: { items: ZipCandidate[] }) {
  return (
    <ul className="divide-y divide-hairline">
      {items.map((system) => (
        <li key={system.pwsid} className="py-3">
          <Link href={`/pws/${system.pwsid}`} className="font-medium underline underline-offset-4">
            {system.name} · {system.pwsid}
          </Link>
          <span className="mt-0.5 block text-sm text-ink-600 dark:text-ink-300">
            {system.matched_by_hand
              ? "Information published by the supplier or its state shows it serves this community. EPA’s files don’t link it to this ZIP code."
              : system.residents_in_zip == null
              ? "This system told EPA it serves this ZIP code, but EPA’s map doesn’t show it here."
              : system.overmapped
                ? `EPA’s map gives this system far more residents than the ${(system.population_served ?? 0).toLocaleString("en-US")} it serves, so its area is probably drawn too large.`
                : `Mapped service area covers about ${system.residents_in_zip.toLocaleString("en-US")} residents here.`}
          </span>
        </li>
      ))}
    </ul>
  );
}

export default async function ResultsPage({ searchParams }: {
  searchParams: Promise<{ zip?: string | string[] }>;
}) {
  const { zip: requestedZip } = await searchParams;
  // A report link must use its own ZIP. The cookie is only for the form's bare /results URL.
  const zip = requestedZip === undefined ? (await cookies()).get("water-zip")?.value : requestedZip;
  if (typeof zip !== "string" || !/^\d{5}$/.test(zip)) {
    return (
      <Section tone="sunken" density="loose">
        <Container>
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-eyebrow uppercase text-brand-600 dark:text-brand-300">
              Water report
            </p>
            <h1 className="mt-3 text-display-2">Enter your ZIP code to find possible suppliers</h1>
            <p className="mx-auto mt-4 max-w-xl text-lede text-ink-600 dark:text-ink-300">
              See which water systems serve the area and what EPA’s records list for them.
            </p>
          </div>
          <div className="mx-auto mt-8 max-w-2xl">
            <AddressSearch variant="compact" />
          </div>
        </Container>
      </Section>
    );
  }

  const { candidates, records, utility, disclaimers, meta } = await runLookup(zip);

  if (!utility || !records) {
    return (
      <Section tone="sunken">
        <Container>
          <div className="mb-8 border-b border-hairline pb-8">
            <p className="text-eyebrow uppercase text-ink-500 dark:text-ink-400">Report for ZIP code</p>
            <h1 className="mt-1 text-title-1">{zip}</h1>
            <div className="mt-5 max-w-xl" data-print-hide>
              <AddressSearch variant="compact" initialAddress={zip} />
            </div>
          </div>
          <div className="space-y-10">
            <EmptyState variant="no-match" registryStatus={meta.registry_status} />
            <Disclaimers disclaimers={disclaimers} />
          </div>
        </Container>
      </Section>
    );
  }

  const several = candidates.length > 1;
  const residents = utility.residents_in_zip;
  // The system EPA's map puts first here. If its area is too large, the map can't settle the match.
  const mapped = candidates.reduce((a, b) => ((b.residents_in_zip ?? -1) > (a.residents_in_zip ?? -1) ? b : a));
  // Some systems told EPA they serve this ZIP code, but its map does not show them here.
  const unmapped = candidates.some((system) => system.residents_in_zip == null);
  const basis = utility.overmapped
    ? `${several ? `EPA’s records link ${candidates.length} systems to this area. ` : ""}EPA’s map gives this one far more residents than the ${(utility.population_served ?? 0).toLocaleString("en-US")} it serves, so another system or a private well may supply your address.`
    : mapped.overmapped
    ? `EPA’s records link ${candidates.length} systems to this area. EPA’s map puts ${mapped.name} first, but gives it far more residents than it serves. This one is our best match, but check the others below.`
    : utility.matched_by_hand
    ? "EPA’s files don’t link this system to the ZIP code. We matched it using information published by the supplier or its state."
    : residents == null
    ? "EPA maps no service area here, but this system reported serving the ZIP code in an EPA survey."
    : several
      ? `${unmapped ? `EPA’s records link ${candidates.length} systems to this area` : `EPA’s map places ${candidates.length} systems in this area`}. This one covers the most residents, about ${residents.toLocaleString("en-US")}.`
      : "This is the only community water system that EPA’s map places in this area.";

  return (
    <Section tone="sunken" density="tight">
      <Container>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0 max-w-3xl">
            <p className="text-eyebrow uppercase text-brand-600 dark:text-brand-300">
              Possible supplier for ZIP code {zip}
            </p>
            <h1 className="mt-2 text-display-2 text-ink-900 dark:text-white">{utility.name}</h1>
            <p className="mt-4 text-base leading-relaxed text-ink-700 dark:text-ink-200">
              {basis} Check the name and system ID on your water bill, because a ZIP code can’t confirm who supplies your address.
              {utility.boundary === "modeled" ? " EPA estimated this system’s boundary, so the match is less certain." : ""}
            </p>
          </div>
          <ReportActions />
        </div>

        <div className="mt-8 space-y-6">
          {several ? (
            <Card className="p-6 sm:p-8">
              <h2 className="text-title-2">Possible suppliers in this ZIP code</h2>
              <p className="my-3 text-sm leading-relaxed text-ink-700 dark:text-ink-200">
                If your bill names a different system, open its records here.
              </p>
              <Candidates items={candidates.slice(0, LISTED)} />
              {candidates.length > LISTED ? (
                <details className="border-t border-hairline pt-3">
                  <summary className="cursor-pointer py-2 text-sm font-semibold">
                    Show {candidates.length - LISTED} more
                  </summary>
                  <Candidates items={candidates.slice(LISTED)} />
                </details>
              ) : null}
            </Card>
          ) : null}

          <Card className="p-6 sm:p-8">
            <h2 className="mb-5 text-title-2">EPA records for {utility.name}</h2>
            <SystemFacts system={records} />
          </Card>
          <SystemRecords system={records} />
          <Disclaimers disclaimers={disclaimers} />
        </div>
      </Container>
    </Section>
  );
}
