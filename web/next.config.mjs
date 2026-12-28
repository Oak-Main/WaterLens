/** @type {import('next').NextConfig} */

// The app loads no third-party scripts, styles, fonts, images, or XHR targets —
// everything is bundled or inlined — so the policy can be genuinely strict.
// 'unsafe-inline' is required for styles (Next/Tailwind inject style tags) and
// for the pre-hydration theme script in app/layout.tsx.
const csp = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://www.googletagmanager.com",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  "connect-src 'self' https://*.google-analytics.com https://*.analytics.google.com",
  "form-action 'self'",
  "frame-ancestors 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "upgrade-insecure-requests",
].join("; ");

const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // Let proxy.ts strip location input from /results/ before canonicalizing it.
  skipTrailingSlashRedirect: true,
  // lib/epa-dataset.ts opens these files at run time, so the build can't find them by itself.
  outputFileTracingIncludes: {
    "/results": ["./data/epa/**/*.gz"],
    "/api/lookup": ["./data/epa/**/*.gz"],
    "/pws/*": ["./data/epa/**/*.gz"],
    "/pws/search": ["./data/epa/directory.json.gz"],
  },
  async redirects() {
    // Keep older /check links usable; the address form lives on the homepage.
    return [
      { source: "/:path((?!results/$).+)/", destination: "/:path", permanent: true },
      { source: "/check", destination: "/#lookup", permanent: false },
      // Legal routes readers and crawlers expect. The text lives on /legal (sections #privacy and #terms).
      { source: "/privacy", destination: "/legal#privacy", permanent: true },
      { source: "/privacy-policy", destination: "/legal#privacy", permanent: true },
      { source: "/terms", destination: "/legal#terms", permanent: true },
      { source: "/affiliate-disclosure", destination: "/legal#affiliate", permanent: true },
    ];
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Content-Security-Policy", value: csp },
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains; preload",
          },
          {
            key: "Permissions-Policy",
            value: "geolocation=(), camera=(), microphone=(), payment=(), usb=()",
          },
          { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
        ],
      },
      {
        source: "/",
        headers: [
          {
            key: "Link",
            value: '<https://www.taptoglass.com/index.md>; rel="alternate"; type="text/markdown"',
          },
        ],
      },
      {
        source: "/standards/nsf-42-vs-53-vs-58-vs-372",
        headers: [
          {
            key: "Link",
            value:
              '<https://www.taptoglass.com/standards/nsf-42-vs-53-vs-58-vs-372.md>; rel="alternate"; type="text/markdown"',
          },
        ],
      },
      {
        source: "/llms.txt",
        headers: [
          { key: "Content-Type", value: "text/markdown; charset=utf-8" },
          { key: "X-Robots-Tag", value: "noindex" },
        ],
      },
      {
        source: "/aeo/:path*.md",
        headers: [
          { key: "Content-Type", value: "text/markdown; charset=utf-8" },
          { key: "X-Robots-Tag", value: "noindex" },
        ],
      },
      {
        // Address-specific reports must never be indexed — belt and braces with
        // the per-page robots directive.
        source: "/results",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          { key: "Cache-Control", value: "private, no-store, max-age=0" },
          { key: "Referrer-Policy", value: "no-referrer" },
        ],
      },
      {
        // Search words are in the address, so don't pass it on or cache it.
        source: "/pws/search",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, follow" },
          { key: "Cache-Control", value: "private, no-store, max-age=0" },
          { key: "Referrer-Policy", value: "no-referrer" },
        ],
      },
      {
        source: "/api/:path*",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          { key: "Cache-Control", value: "private, no-store, max-age=0" },
          { key: "Referrer-Policy", value: "no-referrer" },
        ],
      },
    ];
  },
};

export default nextConfig;
