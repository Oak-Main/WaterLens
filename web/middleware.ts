import { NextRequest, NextResponse } from "next/server";

// Strip legacy location parameters before rendering any HTML, Flight data or analytics.
export function middleware(request: NextRequest) {
  const url = request.nextUrl.clone();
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

export const config = { matcher: ["/results"] };
