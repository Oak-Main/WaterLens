import type { MetadataRoute } from "next";
import { REFERENCE_CHECKED } from "@/lib/contaminant-facts";
import { CONTAMINANTS } from "@/lib/data";
import { EPA_DATA } from "@/lib/epa-dataset";
import { SITE_URL } from "@/lib/site";
import { STATES } from "@/lib/us-states";

export default function sitemap(): MetadataRoute.Sitemap {
  // Use the date a page's content last changed, never the build time. Update it with the page.
  const staticRoutes: MetadataRoute.Sitemap = [
    { url: SITE_URL, lastModified: "2026-12-22", changeFrequency: "weekly", priority: 1 },
    { url: `${SITE_URL}/standards/nsf-42-vs-53-vs-58-vs-372`, lastModified: "2026-12-13", changeFrequency: "monthly", priority: 0.9 },
    { url: `${SITE_URL}/registry`, lastModified: "2026-12-13", changeFrequency: "weekly", priority: 0.9 },
    { url: `${SITE_URL}/contaminants`, lastModified: REFERENCE_CHECKED, changeFrequency: "monthly", priority: 0.8 },
    { url: `${SITE_URL}/pws`, lastModified: EPA_DATA.retrieved, changeFrequency: "weekly", priority: 0.8 },
    { url: `${SITE_URL}/methodology`, lastModified: EPA_DATA.retrieved, changeFrequency: "monthly", priority: 0.6 },
    { url: `${SITE_URL}/about`, lastModified: "2026-12-13", changeFrequency: "yearly", priority: 0.4 },
    { url: `${SITE_URL}/legal`, lastModified: "2026-12-22", changeFrequency: "yearly", priority: 0.3 },
  ];

  const contaminantRoutes: MetadataRoute.Sitemap = CONTAMINANTS.map((c) => ({
    url: `${SITE_URL}/contaminants/${c.code}`,
    lastModified: REFERENCE_CHECKED,
    changeFrequency: "monthly",
    priority: 0.7,
  }));

  const stateRoutes: MetadataRoute.Sitemap = STATES.map(({ slug }) => ({
    url: `${SITE_URL}/pws/state/${slug}`,
    lastModified: EPA_DATA.retrieved,
    changeFrequency: "monthly",
    priority: 0.6,
  }));

  // The larger water systems have their own sitemap, app/pws/sitemap.ts.
  return [...staticRoutes, ...contaminantRoutes, ...stateRoutes];
}
