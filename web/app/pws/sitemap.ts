import type { MetadataRoute } from "next";
import { EPA_DATA, findSystem, allSystems } from "@/lib/epa-dataset";
import { isListed, LARGE_SYSTEM } from "@/lib/epa-directory";
import { SITE_URL } from "@/lib/site";

/** Water system pages that allow indexing. It uses the same test as the pages, so the two can't disagree. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries: MetadataRoute.Sitemap = [];
  for (const [id, , , , population] of await allSystems()) {
    if (population <= LARGE_SYSTEM) break; // most people served first
    const system = await findSystem(id);
    if (system && isListed(system)) {
      entries.push({ url: `${SITE_URL}/pws/${id}`, lastModified: EPA_DATA.retrieved, changeFrequency: "monthly", priority: 0.5 });
    }
  }
  return entries;
}
