import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: [
          "Googlebot",
          "Bingbot",
          "OAI-SearchBot",
          "ChatGPT-User",
          "PerplexityBot",
          "ClaudeBot",
        ],
        allow: "/",
        disallow: ["/api"],
      },
      {
        userAgent: "*",
        allow: "/",
        // /results is deliberately NOT disallowed: it carries a noindex
        // directive, and a crawler blocked by robots.txt can never read it.
        disallow: ["/api"],
      },
    ],
    sitemap: [`${SITE_URL}/sitemap.xml`, `${SITE_URL}/pws/sitemap.xml`],
    // `host` is a non-standard (Yandex) robots directive that Google ignores;
    // it is dropped so robots.txt carries only standard fields.
  };
}
