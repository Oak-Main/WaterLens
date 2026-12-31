import { Container, Section, Card, Badge, IconTile, SectionHeading } from "@/components/ui";
import { Reveal } from "@/components/Reveal";
import type { ReactNode } from "react";

function PinIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M12 21s-6.5-5.7-6.5-10.2A6.5 6.5 0 0 1 18.5 10.8C18.5 15.3 12 21 12 21Z"
        stroke="currentColor"
        strokeWidth="1.6"
      />
      <circle cx="12" cy="10.5" r="2.4" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}

function ReportIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M6 3h9l3 3v15H6V3Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M14 3v4h4" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M9 12h6M9 15.5h6M9 8.5h2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

function FilterIcon() {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M4 5h16l-6 7v6l-4 2v-8L4 5Z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
    </svg>
  );
}

type Step = {
  n: string;
  title: ReactNode;
  body: ReactNode;
  icon: ReactNode;
  tag: string;
};

const STEPS: Step[] = [
  {
    n: "01",
    title: "Enter your ZIP code",
    icon: <PinIcon />,
    tag: "EPA service-area map",
    body: (
      <>
        We compare it with EPA’s map of service areas and list the possible systems. Confirm your supplier on your water bill.
      </>
    ),
  },
  {
    n: "02",
    title: "Read the EPA records",
    icon: <ReportIcon />,
    tag: "EPA data",
    body: (
      <>
        See lead results, violations and PFAS survey results for each system, with dates and links to the source.
      </>
    ),
  },
  {
    n: "03",
    title: "Check a filter claim",
    icon: <FilterIcon />,
    tag: "SKU-level",
    body: (
      <>
        Check the exact model, cartridge and contaminant in a certifier’s directory.
      </>
    ),
  },
];

export function HowItWorks() {
  return (
    <>
      <Section id="how-it-works" tone="sunken">
        <Container>
          <div data-geo-methodology="true">
          <Reveal>
            <SectionHeading
              eyebrow="How it works"
              title="From a ZIP code to EPA’s records"
              lede="TapToGlass uses only your five-digit ZIP code to list possible community water systems for confirmation against your water bill, shows what EPA’s records list for each one, links to the federal source, and explains how to verify NSF/ANSI filter certifications at the exact model and replacement cartridge level."
            />
          </Reveal>

          <Reveal delay={80}>
            <ol className="mt-12 grid gap-6 md:grid-cols-3">
              {STEPS.map((step) => (
                <Card as="li" key={step.n} className="flex flex-col p-7">
                  <div className="flex items-center justify-between">
                    <IconTile>{step.icon}</IconTile>
                    <span className="font-mono text-sm font-semibold text-ink-500 dark:text-ink-300">
                      {step.n}
                    </span>
                  </div>
                  <h3 className="mt-5 text-title-2 text-ink-900 dark:text-white">
                    {step.title}
                  </h3>
                  <p className="mt-3 flex-1 text-sm leading-relaxed text-ink-600 dark:text-ink-300">
                    {step.body}
                  </p>
                  <div className="mt-5">
                    <Badge tone="brand">{step.tag}</Badge>
                  </div>
                </Card>
              ))}
            </ol>
          </Reveal>
          </div>
        </Container>
      </Section>

      <Section id="water-report-guide" interactive tone="sunken" density="tight" className="pt-0">
        <Container>
          <details id="water-report" className="rounded-2xl bg-white px-6 text-ink-900 shadow-sm dark:bg-ink-900 dark:text-white">
            <summary className="cursor-pointer py-5 text-lg font-semibold focus-visible:outline focus-visible:outline-2">
              Which water report covers your home?
            </summary>
            <div className="max-w-3xl space-y-4 pb-6 leading-relaxed">
              <p>Start with the name of your water supplier. The city on your mailing address may have several water systems, and a ZIP code alone can point to the wrong one. Look for the drinking water provider on your bill. If a landlord or building manager handles the account, ask for the supplier’s name and public water system number. You can do this without entering your street address into a public search form.</p>
              <p>Search the utility’s website for “annual drinking water quality report” or “Consumer Confidence Report.” The <a className="font-semibold underline underline-offset-4" href="https://www.epa.gov/ccr/ccr-information-consumers">EPA consumer guide</a> links to a federal search tool if the report is hard to find. Check the name on the cover before you use the results. A wastewater or sewer bill can list a different agency.</p>
              <p>These three examples cover tests conducted in 2025. The year on the cover matters more than the date you downloaded the file.</p>
              <ul className="space-y-3"><li className="ml-5 list-disc"><a className="font-semibold underline underline-offset-4" href="https://www.sandiego.gov/sites/default/files/2026-06/pud-annual-drinking-water-quality-report-2025.pdf">City of San Diego (PDF)</a> identifies its system as 3710020. Match that number with the utility serving your building before applying the report to your household.</li>
              <li className="ml-5 list-disc"><a className="font-semibold underline underline-offset-4" href="https://www.phoenix.gov/content/dam/phoenix/waterservicessite/documents/wsdprimarywqr.pdf">City of Phoenix (PDF)</a> publishes a system report. Use the <a className="font-semibold underline underline-offset-4" href="https://www.phoenix.gov/administration/departments/waterservices/water-quality/water-quality-reports.html">report archive</a> to choose a particular year or language if the current file changes.</li>
              <li className="ml-5 list-disc"><a className="font-semibold underline underline-offset-4" href="https://www.cityofmadison.com/water/documents/water-quality/WaterQualityEnglish.pdf">Madison Water Utility, Wisconsin (PDF)</a> describes where the city’s groundwater comes from. Its <a className="font-semibold underline underline-offset-4" href="https://www.cityofmadison.com/news/2026-05-26/madison-water-utility-releases-latest-annual-drinking-water-quality-report">May 26, 2026 announcement</a> confirms the reporting year.</li></ul>
              <p>Use the annual report to understand the system’s water sources, the substances the utility measured and how it reported those results. Read the units and footnotes before comparing two tables. A result from a system sampling point cannot tell you what a sample from your kitchen faucet would show.</p>
              <p>For an interruption or advisory today, check the supplier’s current alerts and follow the instructions for the affected area. If your question concerns a particular tap, ask the supplier or local health department how to arrange the appropriate testing. If you have a private well, confirm which local well-testing guidance applies instead of assuming the nearby city’s report covers your water.</p>
              <p className="text-sm">Report links checked December 11, 2026.</p>
            </div>
          </details>
        </Container>
      </Section>
    </>
  );
}
