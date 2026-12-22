import { NextRequest, NextResponse } from "next/server";
import { LEGACY_CONTAMINANTS } from "@/lib/legacy-contaminants";

const CONTAMINANT_PREFIX = "/contaminants/";

export function middleware(request: NextRequest) {
  const url = request.nextUrl.clone();

  // Send old contaminant addresses to the page that replaced them.
  if (url.pathname.startsWith(CONTAMINANT_PREFIX)) {
    const code = LEGACY_CONTAMINANTS.get(url.pathname.slice(CONTAMINANT_PREFIX.length));
    if (!code) return NextResponse.next();
    url.pathname = CONTAMINANT_PREFIX + code;
    return NextResponse.redirect(url, 301);
  }

  // Strip legacy location parameters before rendering any HTML, Flight data or analytics.
  if (!url.searchParams.has("address") && !url.searchParams.has("dwelling_type")) {
    return NextResponse.next();
  }
  url.search = "";
  const response = NextResponse.redirect(url, 307);
  response.headers.set("Cache-Control", "private, no-store");
  response.headers.set("Referrer-Policy", "no-referrer");
  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  response.cookies.set("water-zip", "", { path: "/results", maxAge: 0 });
  return response;
}

export const config = { matcher: ["/results", "/contaminants/:slug"] };
