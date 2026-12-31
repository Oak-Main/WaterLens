import type { Metadata, Viewport } from "next";
import { PublicAnalytics } from "@/components/PublicAnalytics";
import localFont from "next/font/local";
import "./globals.css";
import { SiteNav } from "@/components/site/SiteNav";
import { SiteFooter } from "@/components/site/SiteFooter";
import { SITE_NAME, SITE_TITLE, SITE_URL } from "@/lib/site";
const SITE_DESC =
  "Look up a potential water system, find official water records, and learn how to check filter claims.";

// Self-hosted variable faces (files committed under app/fonts). No CDN, no
// network at build or runtime, and the type is the same on every platform.
const sans = localFont({
  src: "./fonts/Inter-Variable.woff2",
  variable: "--font-sans",
  display: "swap",
  weight: "100 900",
  preload: true,
  fallback: ["ui-sans-serif", "system-ui", "-apple-system", "Segoe UI", "Roboto", "sans-serif"],
});

const mono = localFont({
  src: "./fonts/JetBrainsMono-Variable.woff2",
  variable: "--font-mono",
  display: "swap",
  weight: "100 800",
  preload: false,
  fallback: ["ui-monospace", "SFMono-Regular", "Menlo", "monospace"],
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: SITE_TITLE,
    template: `%s · ${SITE_NAME}`,
  },
  description: SITE_DESC,
  applicationName: SITE_NAME,
  keywords: [
    "tap water quality",
    "NSF 53 filter",
    "NSF 58 reverse osmosis",
    "PFAS water filter",
    "lead water filter",
    "EPA water system records",
    "water system lookup by ZIP code",
  ],
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    title: SITE_TITLE,
    description: SITE_DESC,
  },
  twitter: { card: "summary_large_image", title: SITE_NAME, description: SITE_DESC },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1, 'max-video-preview': -1 } },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0d1720" },
  ],
  width: "device-width",
  initialScale: 1,
};

const PRIMARY_SOURCE_CITATIONS = [
  "https://www.epa.gov/ground-water-and-drinking-water/lead-and-copper-rule-improvements",
  "https://www.epa.gov/water-research/consumer-tool-identifying-point-use-and-pitcher-filters-certified-reduce-lead",
  "https://echo.epa.gov/tools/data-downloads",
  "https://info.nsf.org/Certified/DWTU/",
];

const INDEXNOW_KEY = "d390aee0a606d453b3585684871efd3e";

const siteJsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${SITE_URL}/#organization`,
      name: SITE_NAME,
      url: SITE_URL,
      description: SITE_DESC,
      logo: `${SITE_URL}/icon.svg`,
    },
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      name: SITE_NAME,
      url: SITE_URL,
      description: SITE_DESC,
      publisher: { "@id": `${SITE_URL}/#organization` },
    },
    {
      "@type": "WebPage",
      "@id": `${SITE_URL}/#webpage`,
      name: SITE_TITLE,
      url: SITE_URL,
      description: SITE_DESC,
      dateModified: "2026-12-22",
      isPartOf: { "@id": `${SITE_URL}/#website` },
      publisher: { "@id": `${SITE_URL}/#organization` },
      citation: PRIMARY_SOURCE_CITATIONS,
      isBasedOn: PRIMARY_SOURCE_CITATIONS,
    },
  ],
};

// Resolves the theme before first paint, so a dark-mode visitor never sees a
// white flash. It ALWAYS stamps data-theme — Tailwind's `dark:` variants key off
// that attribute, so leaving it unset for OS-preference users would theme the
// CSS variables while leaving every `dark:` utility inert.
// It also marks the document as scripted, which is what gates the scroll-reveal
// start state (see .js .wql-reveal in globals.css): with no JS the sections must
// render visible rather than waiting for an observer that will never run.
const THEME_BOOTSTRAP = `(function(){var d=document.documentElement;d.classList.add("js");try{var s=localStorage.getItem("wql-theme");var t=(s==="dark"||s==="light")?s:(window.matchMedia&&window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light");d.setAttribute("data-theme",t)}catch(e){}})()`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable}`} suppressHydrationWarning>
      <head>
        <meta name="indexnow-key" content={INDEXNOW_KEY} />
        <link rel="alternate" type="application/json" href="/data/page-facts.json" />
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOTSTRAP }} />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(siteJsonLd) }}
        />
      </head>
      <body className="flex min-h-screen flex-col">
        <PublicAnalytics />
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-brand-600 focus:px-4 focus:py-2 focus:text-white"
        >
          Skip to content
        </a>
        <SiteNav />
        <main id="main" className="flex-1">
          {children}
        </main>
        <SiteFooter />
      </body>
    </html>
  );
}
