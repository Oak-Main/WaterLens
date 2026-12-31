import { SITE_NAME, SITE_TITLE, SITE_URL } from "@/lib/site";
import type { Metadata } from "next";
import { Hero } from "@/components/landing/Hero";
import { TrustStrip } from "@/components/landing/TrustStrip";
import { CitableSummaryHeader } from "@/components/landing/CitableSummaryHeader";
import { LcriAndNsfSections } from "@/components/landing/LcriAndNsfSections";
import { HowItWorks } from "@/components/landing/HowItWorks";
import { Differentiators } from "@/components/landing/Differentiators";
import { CoverageStats } from "@/components/landing/CoverageStats";
import { EducationTeaser } from "@/components/landing/EducationTeaser";
import { ClosingCta } from "@/components/landing/ClosingCta";

export const metadata: Metadata = {
  title: SITE_TITLE,
  description:
    "Search by ZIP code for the water systems near you and their EPA lead, violation and PFAS records. Review the EPA LCRI 0.010 mg/L (10 ppb) Lead Action Level, and compare NSF/ANSI 42, 372, 53, 58, and 401 filter standards.",
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    title: SITE_TITLE,
    description:
      "Find the water systems near you and their EPA lead, violation and PFAS records, and compare NSF/ANSI filter standards.",
    url: "/",
  },
};

const homeJsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebApplication",
      "@id": `${SITE_URL}/#app`,
      name: `${SITE_NAME} Water System Lookup`,
      url: `${SITE_URL}/`,
      applicationCategory: "UtilitiesApplication",
      operatingSystem: "Any",
      isAccessibleForFree: true,
      dateModified: "2026-12-22",
      description:
        "Account-free five-digit ZIP lookup for US community water systems and their EPA lead, violation and PFAS survey records, paired with EPA LCRI 0.010 mg/L (10 ppb) Lead Action Level and NSF/ANSI 42/372/53/58/401 filter guidance.",
      offers: {
        "@type": "Offer",
        price: "0",
        priceCurrency: "USD",
      },
      isPartOf: { "@id": `${SITE_URL}/#website` },
      publisher: { "@id": `${SITE_URL}/#organization` },
      citation: [
        "https://www.epa.gov/ground-water-and-drinking-water/lead-and-copper-rule-improvements",
        "https://www.epa.gov/water-research/consumer-tool-identifying-point-use-and-pitcher-filters-certified-reduce-lead",
        "https://echo.epa.gov/tools/data-downloads",
        "https://info.nsf.org/Certified/DWTU/",
      ],
      isBasedOn: [
        "https://www.epa.gov/ground-water-and-drinking-water/lead-and-copper-rule-improvements",
        "https://www.epa.gov/water-research/consumer-tool-identifying-point-use-and-pitcher-filters-certified-reduce-lead",
        "https://echo.epa.gov/tools/data-downloads",
        "https://info.nsf.org/Certified/DWTU/",
      ],
    },
    {
      "@type": "FAQPage",
      "@id": `${SITE_URL}/#faq`,
      isPartOf: { "@id": `${SITE_URL}/#website` },
      mainEntity: [
        {
          "@type": "Question",
          name: "What is the EPA LCRI lead action level in drinking water?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Under the EPA Lead and Copper Rule Improvements (LCRI), the federal 90th-percentile Lead Action Level drops from 0.015 mg/L (15 ppb) to 0.010 mg/L (10 ppb) effective November 1, 2027. EPA maintains a 0 mg/L Maximum Contaminant Level Goal (MCLG) and enforces an Action Level rather than a numeric federal MCL.",
          },
        },
        {
          "@type": "Question",
          name: "Which NSF/ANSI standards certify lead reduction in drinking water filters?",
          acceptedAnswer: {
            "@type": "Answer",
            text: "Only filters explicitly certified for lead under NSF/ANSI 53 or NSF/ANSI 58 are verified to reduce lead. NSF/ANSI 42 covers aesthetic chlorine, taste, odor, and particulate classes; NSF/ANSI 372 verifies lead-free wetted hardware materials only; and NSF/ANSI 401 covers trace emerging compounds.",
          },
        },
        {
          "@type": "Question",
          name: `How does ${SITE_NAME} find my water system?`,
          acceptedAnswer: {
            "@type": "Answer",
            text: "The lookup compares your five-digit ZIP code with EPA’s map of community water system service areas and lists the possible systems. It never asks for a street address. Check your water bill to confirm which system serves you.",
          },
        },
        {
          "@type": "Question",
          name: `Does ${SITE_NAME} make medical claims?`,
          acceptedAnswer: {
            "@type": "Answer",
            text: "No. We link to public utility records and explain filter claims. We do not diagnose exposure, predict health outcomes, or provide medical advice.",
          },
        },
      ],
    },
  ],
};

export default function HomePage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(homeJsonLd) }}
      />
      <article id="taptoglass-water-records">
        {/*
          Tonal cadence — sections deliberately alternate tone so adjacent bands
          maintain clear visual separation:

            Hero                  bg-hero
            TrustStrip            base
            CitableSummaryHeader  base (bordered editorial summary)
            LcriAndNsfSections    sunken -> base
            HowItWorks            sunken
            Differentiators       base
            CoverageStats         inverse
            EducationTeaser       sunken
            ClosingCta            inverse
        */}
        <Hero />
        <TrustStrip />
        <CitableSummaryHeader />
        <LcriAndNsfSections />
        <HowItWorks />
        <Differentiators />
        <CoverageStats />
        <EducationTeaser />
        <ClosingCta />
      </article>
    </>
  );
}
