import type { Metadata } from "next";
import Link from "next/link";
import { SystemSearch } from "@/components/records/SystemSearch";
import { SystemTable } from "@/components/records/SystemTable";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { Container, Eyebrow, Section } from "@/components/ui";
import { searchSystems } from "@/lib/epa-directory";

export const metadata: Metadata = {
  title: "Search water systems",
  description: "Search active community water systems by name, county or EPA system ID.",
  robots: { index: false, follow: true },
};

const LINK = "font-medium underline underline-offset-4";

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  const { q } = await searchParams;
  const query = (Array.isArray(q) ? q[0] : q ?? "").trim().slice(0, 80);
  const zip = /^\d{5}(?:-\d{4})?$/.test(query);
  const { total, rows } = zip ? { total: 0, rows: [] } : await searchSystems(query);
  return (
    <Section tone="sunken" density="default">
      <Container>
        <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Water systems", href: "/pws" }, { label: "Search" }]} />
        <div className="mb-8 mt-6">
          <Eyebrow>Directory</Eyebrow>
          <h1 className="text-display-2">Search water systems</h1>
        </div>
        <SystemSearch query={query} />
        <div className="mt-10">
          {rows.length ? (
            <>
              <h2 className="mb-4 text-title-2">
                {total.toLocaleString("en-US")} {total === 1 ? "system matches" : "systems match"} “{query}”
              </h2>
              <SystemTable rows={rows} label="Matching systems" showState />
              {total > rows.length ? (
                <p className="mt-4 text-sm">This table shows {rows.length}. Add a county or state to narrow the search.</p>
              ) : null}
            </>
          ) : zip ? (
            <p>That looks like a ZIP code. <Link href="/#lookup" className={LINK}>Use the ZIP code lookup</Link> to see the systems near it.</p>
          ) : query ? (
            <p className="max-w-3xl leading-relaxed">
              No active community water system matches “{query}”. Check the name on your water bill, try fewer words, or <Link href="/#lookup" className={LINK}>look up your ZIP code</Link>. Private wells, and systems that only serve places such as schools or workplaces, aren’t listed here.
            </p>
          ) : (
            <p>Enter a name, county or system ID, or <Link href="/pws#states" className={LINK}>browse by state</Link>.</p>
          )}
        </div>
      </Container>
    </Section>
  );
}
