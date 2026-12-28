import { NextRequest, NextResponse } from "next/server";
import { LEGACY_CONTAMINANTS } from "@/lib/legacy-contaminants";

const CONTAMINANT_PREFIX = "/contaminants/";

export function proxy(request: NextRequest) {
  const url = request.nextUrl.clone();

  // Send old contaminant addresses to the page that replaced them.
  if (url.pathname.startsWith(CONTAMINANT_PREFIX)) {
    const code = LEGACY_CONTAMINANTS.get(url.pathname.slice(CONTAMINANT_PREFIX.length));
    if (!code) return NextResponse.next();
    url.pathname = CONTAMINANT_PREFIX + code;
    return NextResponse.redirect(url, 301);
  }

  const zips = url.searchParams.getAll("zip");
  const invalidZip = zips.length > 0 && (zips.length !== 1 || !/^\d{5}$/.test(zips[0]));
  const legacyLocation = url.searchParams.has("address") || url.searchParams.has("dwelling_type");
  const sanitize = invalidZip || legacyLocation;
  if (!sanitize && url.pathname === "/results") {
    return NextResponse.next();
  }
  // Strip unusable location input before rendering HTML or Flight data, and
  // clear the cookie so the cleaned URL opens the lookup form.
  const destination = new URL("/results", request.url);
  if (!sanitize) destination.search = url.search;
  const response = NextResponse.redirect(destination, sanitize ? 307 : 308);
  response.headers.set("Cache-Control", "private, no-store");
  response.headers.set("Referrer-Policy", "no-referrer");
  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  if (sanitize) {
    response.cookies.set("water-zip", "", { path: "/results", maxAge: 0, httpOnly: true, sameSite: "lax" });
  }
  return response;
}

export const config = { matcher: ["/results", "/contaminants/:slug"] };
