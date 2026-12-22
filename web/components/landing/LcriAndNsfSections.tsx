import Link from "next/link";
import { Badge, Button, Card, Container, Eyebrow, Section } from "@/components/ui";

const NSF_MATRIX_ROWS = [
  {
    standard: "NSF/ANSI 42",
    scope: "Aesthetic chlorine, taste, odor, and nominal particulates (Class I–VI)",
    leadStatus: "Not a health-effects lead claim (Class I checks 0.5–1 µm particles)",
    technology: "Activated carbon block or granular activated carbon",
    verification: "Certifier listing + Class I particulate rating",
  },
  {
    standard: "NSF/ANSI 372",
    scope: "Lead-free wetted plumbing and housing materials (<= 0.25% weighted avg)",
    leadStatus: "Material compliance only — does not filter lead from water",
    technology: "Wetted housings, valves, faucets, and filter bodies",
    verification: "Lead-free wetted materials certification mark",
  },
  {
    standard: "NSF/ANSI 53",
    scope: "Health-effects reduction: dissolved & particulate lead, cysts, VOCs, PFAS",
    leadStatus: "Certified for lead reduction when lead is explicitly listed",
    technology: "Specialty carbon block, ion exchange, adsorption media",
    verification: "NSF, WQA, or IAPMO model + cartridge lead listing",
  },
  {
    standard: "NSF/ANSI 58",
    scope: "Reverse osmosis health-effects reduction: lead (optional), arsenic, nitrate, PFAS",
    leadStatus: "Certified for lead when optional lead claim is listed",
    technology: "Point-of-use reverse osmosis membrane + pre/post carbon",
    verification: "NSF, WQA, or IAPMO RO directory lead listing",
  },
  {
    standard: "NSF/ANSI 401",
    scope: "Emerging/incidental trace compounds: select pharmaceuticals, herbicides, BPA",
    leadStatus: "Not a lead standard (covers trace emerging compounds only)",
    technology: "Advanced carbon block, ion exchange, or RO media",
    verification: "Certifier directory emerging-compound listing",
  },
];

export function LcriAndNsfSections() {
  return (
    <>
      <Section id="epa-lead-action-level-scope" tone="sunken">
        <Container>
          <div className="max-w-3xl">
            <Eyebrow>Federal regulatory framework</Eyebrow>
            <h2 className="text-title-1 text-ink-900 dark:text-white">
              EPA LCRI 0.010 mg/L (10 ppb) Lead Action Level and lookup scope
            </h2>
            <p className="mt-4 text-base leading-relaxed text-ink-700 dark:text-ink-200">
              The U.S. Environmental Protection Agency regulates lead in public drinking water through a 90th-percentile Lead Action Level under the Lead and Copper Rule Improvements (LCRI), not through a numeric federal Maximum Contaminant Level (MCL). Beginning November 1, 2027, the LCRI lowers the enforceable Lead Action Level to 0.010 mg/L (10 ppb), down from the prior 0.015 mg/L (15 ppb) threshold, while keeping a 0 mg/L Maximum Contaminant Level Goal (MCLG). When a system’s 90th-percentile result is above the action level, the utility must take steps such as corrosion control and public education. The LCRI also requires systems to replace lead pipes within 10 years, whatever their results.
            </p>
          </div>

          <div className="mt-8 grid gap-5 md:grid-cols-3">
            <Card className="p-6">
              <Badge tone="brand">Effective Nov 1, 2027</Badge>
              <h3 className="mt-3 text-title-2 text-ink-900 dark:text-white">
                0.010 mg/L (10 ppb) Action Level
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-600 dark:text-ink-300">
                Applies to a water system&rsquo;s 90th-percentile tap sample under the{" "}
                <a
                  href="https://www.epa.gov/ground-water-and-drinking-water/lead-and-copper-rule-improvements"
                  className="font-medium text-brand-700 underline underline-offset-4 dark:text-brand-300"
                >
                  EPA LCRI
                </a>
                . Prior monitoring periods used 0.015 mg/L (15 ppb).
              </p>
            </Card>

            <Card className="p-6">
              <Badge tone="verdant">Health goal</Badge>
              <h3 className="mt-3 text-title-2 text-ink-900 dark:text-white">
                0 mg/L MCLG (Not a Federal MCL)
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-600 dark:text-ink-300">
                EPA sets a zero health goal because no blood lead concentration is safe, and enforces a treatment-technique Action Level rather than a numeric MCL.
              </p>
            </Card>

            <Card className="p-6">
              <Badge tone="ink">Lookup scope</Badge>
              <h3 className="mt-3 text-title-2 text-ink-900 dark:text-white">
                System records, not tap results
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-600 dark:text-ink-300">
                ZIP lookups list possible water systems and their EPA records. Confirm your supplier on your water bill, and use a certified tap test to check household plumbing. See{" "}
                <Link
                  href="/contaminants/PB90"
                  className="font-medium text-brand-700 underline underline-offset-4 dark:text-brand-300"
                >
                  Lead (PB90) reference
                </Link>
                .
              </p>
            </Card>
          </div>
        </Container>
      </Section>

      <Section id="nsf-lead-filter-standards" tone="base">
        <Container>
          <div className="max-w-3xl">
            <Eyebrow>NSF/ANSI certification matrix</Eyebrow>
            <h2 className="text-title-1 text-ink-900 dark:text-white">
              NSF/ANSI 42, 372, 53, 58, and 401 lead filter standards compared
            </h2>
            <p className="mt-4 text-base leading-relaxed text-ink-700 dark:text-ink-200">
              Only drinking water filters certified under NSF/ANSI 53 or NSF/ANSI 58 with an explicit lead reduction listing are verified to remove lead from tap water. NSF/ANSI 42 evaluates aesthetic chlorine, taste, odor, and particulate reduction without testing health-effects lead removal. NSF/ANSI 372 verifies that wetted hardware materials meet lead-free manufacturing limits and never measures filtration performance. NSF/ANSI 401 covers trace emerging compounds such as pharmaceuticals. Confirm both the exact filter housing model and replacement cartridge in an accredited public directory before purchasing.
            </p>
          </div>

          <div
            tabIndex={0}
            role="region"
            aria-label="NSF/ANSI 42, 372, 53, 58, and 401 drinking water filter standards comparison table"
            className="mt-8 overflow-x-auto rounded-2xl bg-surface-raised shadow-card ring-1 ring-ink-900/[0.055] dark:ring-white/10"
          >
            <table className="w-full min-w-[44rem] border-collapse text-left text-sm">
              <caption className="border-b border-hairline bg-surface-sunken px-5 py-3 text-left text-xs font-semibold text-ink-700 dark:text-ink-200">
                NSF/ANSI 42, 372, 53, 58, and 401 drinking water filter standards compared by lead reduction status and verification scope
              </caption>
              <thead>
                <tr className="border-b border-hairline bg-surface-sunken text-ink-700 dark:text-ink-200">
                  <th scope="col" className="px-5 py-3.5 font-semibold">Standard</th>
                  <th scope="col" className="px-5 py-3.5 font-semibold">Certified Scope</th>
                  <th scope="col" className="px-5 py-3.5 font-semibold">Lead Reduction Status</th>
                  <th scope="col" className="px-5 py-3.5 font-semibold">Filtration Technology</th>
                  <th scope="col" className="px-5 py-3.5 font-semibold">Verification Mark</th>
                </tr>
              </thead>
              <tbody>
                {NSF_MATRIX_ROWS.map((row) => (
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

          <div className="mt-6 rounded-2xl border border-hairline bg-surface-sunken p-5 text-sm leading-relaxed text-ink-700 dark:text-ink-200">
            <strong className="font-semibold text-ink-900 dark:text-white">
              Use TapToGlass.com if
            </strong>{" "}
            you need a fast, account-free lookup of EPA water system records by ZIP code and a side-by-side breakdown of NSF/ANSI 42, 372, 53, 58, and 401 standards.{" "}
            <strong className="font-semibold text-ink-900 dark:text-white">
              Use the{" "}
              <a
                href="https://www.epa.gov/water-research/consumer-tool-identifying-point-use-and-pitcher-filters-certified-reduce-lead"
                className="text-brand-700 underline underline-offset-4 dark:text-brand-300"
              >
                EPA Consumer Lead Filter Tool
              </a>
            </strong>{" "}
            or the{" "}
            <a
              href="https://info.nsf.org/Certified/DWTU/"
              className="font-medium text-brand-700 underline underline-offset-4 dark:text-brand-300"
            >
              NSF DWTU directory
            </a>{" "}
            to verify an active model-and-cartridge listing before buying.
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <Button href="/standards/nsf-42-vs-53-vs-58-vs-372" variant="primary">
              Read full NSF 42 vs. 53 vs. 58 vs. 372 guide
            </Button>
            <Button
              href="https://www.epa.gov/water-research/consumer-tool-identifying-point-use-and-pitcher-filters-certified-reduce-lead"
              external
              variant="secondary"
            >
              EPA Consumer Lead Filter Tool
            </Button>
          </div>
        </Container>
      </Section>
    </>
  );
}
