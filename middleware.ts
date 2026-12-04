import { NextRequest, NextResponse } from "next/server";
import { getSiteSettings } from "@/lib/site-settings/getSiteSettings";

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

  try {
    const settings = await getSiteSettings();

    if (settings?.maintenanceMode === true) {
      const maintenanceUrl = request.nextUrl.clone();

      maintenanceUrl.pathname = "/maintenance";
      maintenanceUrl.search = "";

      return NextResponse.rewrite(maintenanceUrl);
    }
  } catch (error) {
    console.error(
      "[Maintenance Middleware] Failed to read SiteSettings:",
      error
    );
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image).*)",
  ],
};