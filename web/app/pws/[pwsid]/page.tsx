import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SystemFacts, SystemRecords } from "@/components/records/SystemRecords";
import { Button, Card, Container, Eyebrow, Section } from "@/components/ui";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { DISCLAIMER_PLUMBING } from "@/lib/constants";
import { findSystem } from "@/lib/epa-dataset";
import { displayName } from "@/lib/epa-labels";
import { PUBLIC_WATER_SYSTEMS, publicWaterSystem } from "@/lib/public-water-systems";

// Every active community water system in data/epa has a page, built on its first visit.
export const dynamicParams = true;

export function generateStaticParams() {
  return PUBLIC_WATER_SYSTEMS.map(({ pwsid }) => ({ pwsid }));
}

export async function generateMetadata(
  { params }: { params: Promise<{ pwsid: string }> }
): Promise<Metadata> {
  const system = await findSystem((await params).pwsid);
  if (!system) {
    return { title: "Water system not found", robots: { index: false, follow: true } };
  }

  const name = publicWaterSystem(system.id)?.name ?? displayName(system.name);
  const title = `${name} (${system.id})`;
  const description = `EPA records for ${name}: lead and copper results, violations and PFAS survey results.`;
  const url = `/pws/${system.id}`;
  return {
    title,
    description,
    openGraph: { title, description, url },
    alternates: { canonical: url },
    robots: { index: false, follow: true },
  };
}

export default async function PwsPage({ params }: { params: Promise<{ pwsid: string }> }) {
  const system = await findSystem((await params).pwsid);
  if (!system) notFound();
  const profile = publicWaterSystem(system.id);
  const name = profile?.name ?? displayName(system.name);

  return (
    <>
      <Section tone="sunken" density="default" className="pb-10">
        <Container>
          <Breadcrumbs
            items={[
              { label: "Home", href: "/" },
              { label: "Water systems", href: "/pws" },
              { label: name },
            ]}
          />
          <div className="mb-8 mt-6 animate-fade-up">
            <Eyebrow>Community water system</Eyebrow>
            <h1 className="text-display-2">{name}</h1>
          </div>
          <SystemFacts system={system} />
          {profile ? (
            <div className="mt-6 flex flex-wrap gap-3">
              <Button href={profile.registryUrl} variant="secondary" size="md">Official system information</Button>
              <Button href={profile.reportsUrl} variant="secondary" size="md">Utility water quality reports</Button>
            </div>
          ) : null}
        </Container>
      </Section>

      <Section id="records" density="default">
        <Container>
          <h2 className="mb-6 text-title-1">What EPA’s records list</h2>
          <SystemRecords system={system} />
        </Container>
      </Section>

      <Section id="plumbing" tone="sunken" density="tight">
        <Container>
          <Card className="p-6">
            <h2 className="text-title-2">A note on your home’s plumbing</h2>
            <p className="mt-3 max-w-3xl text-sm leading-relaxed text-ink-600 dark:text-ink-300">
              {DISCLAIMER_PLUMBING}
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              <Button href="/methodology" variant="ghost" size="sm">How we source the data <span aria-hidden="true">→</span></Button>
              <Button href="/pws" variant="ghost" size="sm">Water systems directory <span aria-hidden="true">→</span></Button>
            </div>
          </Card>
        </Container>
      </Section>
    </>
  );
}
