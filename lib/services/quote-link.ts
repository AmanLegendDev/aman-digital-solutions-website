/** Preserve custom CTA destinations and the authoritative offer context. */
export function serviceQuoteLink(href?: string | null, slug?: string | null): string {
  const value = href?.trim() || "/start-a-project";
  if (!slug) return value;
  const [path, query = ""] = value.split("?", 2);
  if (path !== "/start-a-project" && path !== "/booking") return value;
  const params = new URLSearchParams(query);
  if (params.has("offer")) return value;
  params.set("service", slug);
  return "/start-a-project?" + params.toString();
}
