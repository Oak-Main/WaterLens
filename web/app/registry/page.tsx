import { SITE_NAME } from "@/lib/site";
import type { Metadata } from "next";
import Link from "next/link";
import { Card, Container, Eyebrow, Section } from "@/components/ui";
import { Breadcrumbs } from "@/components/site/Breadcrumbs";
import { FilterGuidance } from "@/components/FilterGuidance";
import { FILTERS } from "@/lib/data";
import { FORM_FACTOR_LABEL } from "@/lib/format";

const DESCRIPTION =
  "Find a filter model and learn how to check the certifier’s listing for the exact cartridge, substance and reduction claim.";

export const metadata: Metadata = {
  title: "Filter Certification Registry",
  description: DESCRIPTION,
  alternates: { canonical: "/registry" },
  openGraph: {
    title: `Filter Certification Registry · ${SITE_NAME}`,
    description: DESCRIPTION,
    type: "website",
    url: "/registry",
  },
};

export default function RegistryPage() {
  const catalog = FILTERS.filter(f => f.active).sort((a,b) => a.brand.localeCompare(b.brand));
  return (
    <>
      <Section tone="sunken" density="tight" className="pb-10">
        <Container>
          <Breadcrumbs
            items={[
              { label: "Home", href: "/" },
              { label: "Filter Certification Registry" },
            ]}
          />

          <div className="mt-6 max-w-3xl animate-fade-up">
            <Eyebrow>Independent reference</Eyebrow>
            <h1 className="text-display-2">Filter Certification Registry</h1>
            <p className="mt-5 text-lede text-ink-600 dark:text-ink-300">
              Match the model on your filter with the replacement cartridge you use. A product’s appearance here does not establish that it reduces a particular contaminant.
            </p>
          </div>
        </Container>
      </Section>
      <Section id="standards">
        <Container>
          <div className="grid gap-10 lg:grid-cols-2">
            <div>
              <h2 className="mb-5 text-title-1">How to check a filter’s lead claim</h2>
              <FilterGuidance lead />
            </div>
            <Card className="self-start p-6">
              <h2 className="text-title-2">What the numbers mean</h2>
              <dl className="mt-4 divide-y divide-hairline">
                {[
                  ["42", "Aesthetic effects such as taste and odor. Check the specific particulate class when applicable."],
                  ["53", "Health-related effects. Check each named reduction claim."],
                  ["58", "Reverse osmosis systems. Specific reductions such as lead can be optional."],
                  ["401", "Specific emerging compounds listed for the product."],
                  ["372", "Lead content of materials in contact with water. This mark does not establish lead removal."],
                ].map(([standard, scope]) => (
                  <div key={standard} className="py-3">
                    <dt className="font-semibold">NSF/ANSI {standard}</dt>
                    <dd className="mt-1 text-sm text-ink-600 dark:text-ink-300">{scope}</dd>
                  </div>
                ))}
              </dl>
              <div className="mt-4 border-t border-hairline pt-4">
                <Link
                  href="/standards/nsf-42-vs-53-vs-58-vs-372"
                  className="text-sm font-semibold text-brand-700 underline underline-offset-4 hover:text-brand-800 dark:text-brand-300"
                >
                  Read the full NSF/ANSI 42 vs. 53 vs. 58 vs. 372 lead filter comparison
                </Link>
              </div>
            </Card>
          </div>
        </Container>
      </Section>
      <Section id="registry" tone="sunken">
        <Container>
          <h2 className="text-title-1">Find a model</h2>
          <p className="mt-3 max-w-prose text-ink-600 dark:text-ink-300">We couldn’t verify a current lead reduction certification for the exact model and cartridge combinations below. Check the certifier’s listing before relying on a filter for lead reduction.</p>
          <ul className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {catalog.map(f => (
              <Card as="li" key={f.id} className="p-6">
                <Eyebrow>{FORM_FACTOR_LABEL[f.form_factor]}</Eyebrow>
                <h3 className="mt-2 text-title-2">{f.brand} {f.model}</h3>
                <p className="mt-1 text-sm text-ink-600 dark:text-ink-300">{f.sku}</p>
                <p className="mt-5 border-t border-hairline pt-4 text-sm font-semibold">Certification pending verification</p>
              </Card>
            ))}
          </ul>
        </Container>
      </Section>
    </>
  );
}
