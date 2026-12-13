import Link from "next/link";
import { Container, Section } from "@/components/ui";
import { WaveDivider } from "@/components/graphics/WaveDivider";
import { CONTAMINANTS, FILTERS } from "@/lib/data";

export function CoverageStats() {
  return (
    <>
      <WaveDivider className="text-brand-950" />
      <Section id="coverage" interactive tone="inverse" density="loose">
        <Container>
          <h2 className="text-display-2 text-white">Read the evidence behind a claim</h2>
          <div className="mt-8 grid gap-6 md:grid-cols-2">
            {[
              { href: "/contaminants", count: CONTAMINANTS.length, label: "contaminants",
                detail: "Compare regulatory limits, health goals and follow-up requirements with the terms in your utility report.", link: "Read the glossary" },
              { href: "/registry", count: FILTERS.filter(f => f.active).length, label: "filter models",
                detail: "Find a model and learn how to check its cartridge and reduction claims. Product certifications are under review.", link: "Check a model" },
            ].map(item => (
              <Link key={item.href} href={item.href} className="rounded-2xl border border-white/20 bg-white/5 p-7 text-white transition-colors hover:bg-white/10">
                <h3 className="text-title-1 text-white"><span className="mr-2 text-display-2 tabular-nums text-brand-200">{item.count}</span> {item.label}</h3>
                <p className="my-5 max-w-prose leading-relaxed text-ink-100">{item.detail}</p>
                <span className="font-semibold underline underline-offset-4">{item.link}</span>
              </Link>
            ))}
          </div>
        </Container>
      </Section>
      <WaveDivider className="text-brand-950" flip />
    </>
  );
}
