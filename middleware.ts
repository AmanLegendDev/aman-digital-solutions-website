import { NextRequest, NextResponse } from "next/server";
import { getMaintenanceMode } from "@/lib/site-settings/getMaintenanceMode";

export const runtime = "nodejs";

// Permanently removed blog URL.
const gonePaths = new Set([
  "/blog/how-much-does-a-business-website-cost-in-shimla-in-2026-a-practical-guide",
]);

export async function middleware(request: NextRequest) {
  const pathname =
    request.nextUrl.pathname.replace(/\/+$/, "") || "/";

  // Permanently removed content: return HTTP 410 Gone.
  if (gonePaths.has(pathname)) {
    return new NextResponse("410 Gone", {
      status: 410,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "X-Robots-Tag": "noindex",
      },
    });
  }

  /*
   * Always allow:
   * - Admin dashboard
   * - Admin/API routes
   * - NextAuth
   * - Login page
   * - Maintenance page
   * - Next.js internal assets
   * - Static files
   * - Robots and sitemap
   */
  if (
    pathname.startsWith("/admin") ||
    pathname.startsWith("/api") ||
    pathname === "/login" ||
    pathname.startsWith("/maintenance") ||
    pathname.startsWith("/_next") ||
    pathname === "/favicon.ico" ||
    pathname === "/robots.txt" ||
    pathname === "/sitemap.xml" ||
    pathname.includes(".")
  ) {
    return NextResponse.next();
  }

  if (await getMaintenanceMode()) {
    const maintenanceUrl = request.nextUrl.clone();

    maintenanceUrl.pathname = "/maintenance";
    maintenanceUrl.search = "";

    return NextResponse.rewrite(maintenanceUrl, { status: 503, headers: { "Retry-After": "300", "Cache-Control": "no-store" } });
  }

  return NextResponse.next();
}

export const config = {
  // Skip Next.js internals and static files (anything with a file
  // extension) so they never reach the middleware.
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\..*).*)",
  ],
};