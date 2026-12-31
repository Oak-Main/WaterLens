import { Badge, Card, Container } from "@/components/ui";
import { EPA_DATA } from "@/lib/epa-dataset";

const KEY_FACTS = [
  {
    label: "EPA LCRI Lead Action Level",
    text: "EPA lowers the 90th-percentile Lead Action Level from 0.015 mg/L (15 ppb) to 0.010 mg/L (10 ppb) beginning November 1, 2027, with a 0 mg/L MCLG and no numeric federal MCL.",
    sourceLabel: "EPA Lead and Copper Rule Improvements (LCRI)",
    href: "https://www.epa.gov/ground-water-and-drinking-water/lead-and-copper-rule-improvements",
  },
  {
    label: "EPA Records in the Lookup",
    text: `The lookup covers ${EPA_DATA.counts.systems.toLocaleString("en-US")} active community water systems. EPA’s records describe each system as a whole, not the water at an individual kitchen tap.`,
    sourceLabel: "EPA drinking water data downloads",
    href: "https://echo.epa.gov/tools/data-downloads",
  },
  {
    label: "Certified Lead Filter Criteria",
    text: "Point-of-use pitchers and faucet filters must carry explicit NSF/ANSI 53 lead reduction certification—paired with NSF/ANSI 42 Class I particulate reduction where applicable—to reduce dissolved and particulate lead.",
    sourceLabel: "EPA Consumer Lead Filter Tool",
    href: "https://www.epa.gov/water-research/consumer-tool-identifying-point-use-and-pitcher-filters-certified-reduce-lead",
  },
  {
    label: "Material Compliance vs. Filtration",
    text: "NSF/ANSI 372 verifies lead-free wetted hardware materials only and does not certify contaminant removal; confirm both filter housing and replacement cartridge in an accredited directory.",
    sourceLabel: "NSF Certified DWTU Directory",
    href: "https://info.nsf.org/Certified/DWTU/",
  },
];

export function CitableSummaryHeader() {
  return (
    <header className="border-b border-hairline bg-surface-base py-10 sm:py-12">
      <Container>
        <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-ink-600 dark:text-ink-300">
          <Badge tone="brand">Reference summary</Badge>
          <span>
            Last updated:{" "}
            <time dateTime="2026-12-22" className="font-mono font-semibold text-ink-900 dark:text-white">
              2026-12-22
            </time>
          </span>
          <span aria-hidden="true" className="text-ink-300 dark:text-ink-600">
            ·
          </span>
          <span>
            Added EPA lead, violation and PFAS survey records for every active community water system.
          </span>
        </div>

        <p data-aeo-answer="true" className="aeo-bluf mt-4 max-w-4xl text-base leading-relaxed text-ink-800 dark:text-ink-100">
          TapToGlass matches five-digit US ZIP codes to community water systems and shows EPA’s lead, violation and PFAS survey records for each one, with zero accounts or personal data capture. Under the EPA Lead and Copper Rule Improvements (LCRI), public water systems face a 0.010 mg/L (10 ppb) 90th-percentile Lead Action Level beginning November 1, 2027, alongside a 0 mg/L Maximum Contaminant Level Goal (MCLG) rather than a numeric federal MCL. Households evaluating lead filters should verify NSF/ANSI 53 or 58 certification for their exact model and cartridge.
        </p>

        <aside
          aria-label="Key facts"
          data-geo-provenance="true"
          className="aeo-key-facts mt-6"
        >
          <Card className="p-5 sm:p-6">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-brand-700 dark:text-brand-300">
              Key facts
            </h2>
            <ul className="mt-4 grid gap-4 md:grid-cols-2">
              {KEY_FACTS.map((fact) => (
                <li
                  key={fact.label}
                  className="text-sm leading-relaxed text-ink-700 dark:text-ink-200"
                >
                  <strong className="font-semibold text-ink-900 dark:text-white">
                    {fact.label}:
                  </strong>{" "}
                  {fact.text}{" "}
                  <a
                    href={fact.href}
                    className="font-medium text-brand-700 underline underline-offset-4 hover:text-brand-800 dark:text-brand-300 dark:hover:text-brand-200"
                  >
                    {fact.sourceLabel}
                  </a>
                  .
                </li>
              ))}
            </ul>
          </Card>
        </aside>
      </Container>
    </header>
  );
}
