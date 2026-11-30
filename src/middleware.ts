import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function middleware(request: NextRequest) {
  const origin = request.headers.get("origin");
  const allow = (process.env.CORS_ORIGINS ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
  const permitted = Boolean(origin && allow.includes(origin));
  if (request.method === "OPTIONS") {
    const response = new NextResponse(null, { status: 204 });
    apply(response, origin, permitted);
    return response;
  }
  const response = NextResponse.next();
  apply(response, origin, permitted);
  return response;
}

function apply(response: NextResponse, origin: string | null, permitted: boolean) {
  if (!permitted || !origin) return;
  response.headers.set("access-control-allow-origin", origin);
  response.headers.set("vary", "Origin");
  response.headers.set("access-control-allow-credentials", "true");
  response.headers.set("access-control-allow-headers", "content-type, authorization, x-api-key");
  response.headers.set("access-control-allow-methods", "GET, POST, PUT, OPTIONS");
  response.headers.set("access-control-max-age", "600");
}

export const config = { matcher: "/api/:path*" };
