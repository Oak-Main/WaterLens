import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  if (request.headers.get("sec-fetch-site") === "cross-site" ||
      !request.headers.get("content-type")?.startsWith("application/json") ||
      Number(request.headers.get("content-length")) > 128) {
    return new NextResponse(null, { status: 400 });
  }
  const body = await request.json().catch(() => null);
  if (typeof body?.zip !== "string" || !/^\d{5}$/.test(body.zip)) {
    return new NextResponse(null, { status: 422 });
  }
  const response = new NextResponse(null, { status: 204, headers: { "cache-control": "private, no-store" } });
  response.cookies.set("water-zip", body.zip, {
    httpOnly: true, sameSite: "lax", secure: request.nextUrl.protocol === "https:" || process.env.VERCEL === "1",
    path: "/results", maxAge: 300,
  });
  return response;
}
