// Only public marketing pages belong in analytics. Unknown/private routes fail closed.
const publicPages = new Set([
  "/", "/about", "/services", "/projects", "/pricing", "/offers",
  "/locations", "/blog", "/gallery", "/reviews", "/faq", "/contact",
  "/start-a-project", "/privacy", "/terms",
]);
const publicDetail = /^\/(services|projects|offers|locations|blog|gallery)\/[a-z0-9][a-z0-9-]*$/i;

export function safeAnalyticsPath(value: string): string | undefined {
  try {
    value = value.trim();
    if (!value.startsWith("/") || value.startsWith("//")) return undefined;
    const path = decodeURIComponent(value.split(/[?#]/, 1)[0]).replace(/\/+$/, "") || "/";
    if (publicPages.has(path) || publicDetail.test(path)) return path;
  } catch {
    // Malformed encoding is not a public path.
  }
  return undefined;
}

export function safeAnalyticsReferrer(value: string): string | undefined {
  try {
    const url = new URL(value);
    if (url.protocol === "https:" || url.protocol === "http:") return url.origin;
  } catch {
    // Never include credentials, query parameters or path tokens.
  }
  return undefined;
}

// Also hide historical private path/destination records from admin reporting.
export const publicAnalyticsFilter = {
  pagePath: { $regex: /^\/(?:$|(?:about|services|projects|pricing|offers|locations|blog|gallery|reviews|faq|contact|start-a-project|privacy|terms)\/?$|(?:services|projects|offers|locations|blog|gallery)\/[a-z0-9][a-z0-9-]*\/?$)/i },
  "properties.destination_path": { $not: /^\/(?:bill|admin|login|api)(?:\/|$)/i },
};
