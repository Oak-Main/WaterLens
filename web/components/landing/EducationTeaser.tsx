import { Container, Section, Card, Badge, Button, SectionHeading } from "@/components/ui";
import { Reveal } from "@/components/Reveal";
import type { ReactNode } from "react";

type Standard = {
  code: string;
  title: string;
  body: ReactNode;
  tone: "verdant" | "brand" | "ink";
  /** Set for the standard that is actively mis-sold; carried by weight, not hue. */
  emphasis?: boolean;
  tag: string;
};

const STANDARDS: Standard[] = [
  {
    code: "NSF 42",
    title: "Aesthetic effects",
    tone: "ink",
    tag: "Taste & odor",
    body: (
      <>
        Check which taste, odor or particulate claims the listing covers. The standard number alone cannot establish lead reduction.
      </>
    ),
  },
  {
    code: "NSF 53",
    title: "Health contaminants",
    tone: "brand",
    tag: "Specific reductions",
    body: (
      <>
        Look for a named contaminant such as lead in the listing for your model and replacement cartridge.
      </>
    ),
  },
  {
    code: "NSF 58",
    title: "Reverse osmosis",
    tone: "verdant",
    tag: "Check optional claims",
    body: (
      <>
        Lead reduction is an optional claim for reverse osmosis systems. Check the listing for the reductions you need.
      </>
    ),
  },
  {
    code: "NSF 372",
    title: "Lead-free materials",
    tone: "ink",
    emphasis: true,
    tag: "Often misread",
    body: (
      <>
        This standard covers lead content in materials that touch water. A separate claim is needed to establish lead reduction.
      </>
    ),
  },
];

export function EducationTeaser() {
  return (
    <Section id="learn" tone="sunken">
      <Container>
        <Reveal>
          <SectionHeading
            eyebrow="The distinction that drives everything"
            title="How to read a filter label"
            lede="Filter labels combine aesthetic, material-safety, and health-effects standards that cover very different risks. Start with the NSF/ANSI standard number—42, 53, 58, 372, or 401—and confirm that your exact housing model and replacement cartridge carry an active contaminant reduction listing in the certifier’s public directory."
          />
        </Reveal>

        <Reveal delay={80}>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {STANDARDS.map((s) => (
              <Card key={s.code} className="flex flex-col p-6">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-sm font-semibold text-ink-900 dark:text-white">
                    {s.code}
                  </span>
                  <Badge
                    tone={s.tone}
                    className={
                      s.emphasis
                        ? "border-transparent bg-brand-800 text-white dark:bg-brand-300 dark:text-brand-950"
                        : undefined
                    }
                  >
                    {s.tag}
                  </Badge>
                </div>
                <h3 className="mt-4 text-title-2 text-ink-900 dark:text-white">
                  {s.title}
                </h3>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-ink-600 dark:text-ink-300">
                  {s.body}
                </p>
              </Card>
            ))}
          </div>
        </Reveal>

        <Reveal delay={140}>
          <div className="mt-10 flex flex-col gap-3 sm:flex-row">
            <Button href="/standards/nsf-42-vs-53-vs-58-vs-372" variant="primary">
              Compare NSF 42, 53, 58 &amp; 372
            </Button>
            <Button href="/registry" variant="secondary">
              Explore the Filter Registry
            </Button>
            <Button href="/contaminants" variant="secondary">
              Contaminant glossary
            </Button>
          </div>
        </Reveal>
      </Container>
    </Section>
  );
}
