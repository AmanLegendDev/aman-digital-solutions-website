/**
 * This deployment has a single canonical public origin. Preview deployments
 * intentionally advertise the production URL rather than indexing a Vercel alias.
 */
export const SITE_URL = "https://www.amandigitalsolutions.com";
export function siteUrl(path = "/"): string {
  if (!path.startsWith("/") || path.startsWith("//")) throw new Error("Expected a site-relative path");
  return path === "/" ? SITE_URL : SITE_URL + path;
}

export function safeJsonLd(value: unknown): string {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}
