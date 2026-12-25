import sanitizeHtml from "sanitize-html";

/*
 * Blog posts are written in the admin editor (TipTap) or pasted as HTML.
 * Before rendering, the HTML is cleaned so that a compromised admin
 * account or a pasted snippet cannot run scripts for visitors.
 *
 * Kept on purpose: headings, lists, tables, code blocks, images, video,
 * YouTube/Vimeo embeds, id/class/style attributes (anchors, TipTap colours
 * and highlights, table styling used by existing posts).
 * Removed: <script>, event handlers (onclick...), javascript: links,
 * iframes from any other host.
 *
 * JSON-LD blocks inside the content are extracted first, validated as JSON
 * and returned separately so the page can render them safely.
 */

const JSON_LD_PATTERN =
  /<script\s+type=["']application\/ld\+json["']\s*>([\s\S]*?)<\/script>/gi;

export type SanitizedBlogContent = {
  html: string;
  jsonLd: string[];
};

export function sanitizeBlogContent(
  rawHtml: string,
  options: { article?: boolean } = {}
): SanitizedBlogContent {
  const jsonLd: string[] = [];

  const withoutJsonLd = rawHtml.replace(
    JSON_LD_PATTERN,
    (_match, body: string) => {
      try {
        const parsed = JSON.parse(body);

        // Escape "<" so the JSON can never close its own <script> tag.
        jsonLd.push(JSON.stringify(parsed).replace(/</g, "\\u003c"));
      } catch {
        // Invalid JSON-LD is dropped.
      }

      return "";
    }
  );

  const html = sanitizeHtml(withoutJsonLd, {
    allowedTags: [
      ...sanitizeHtml.defaults.allowedTags,
      "h1",
      "h2",
      "img",
      "figure",
      "figcaption",
      "mark",
      "u",
      "s",
      "sub",
      "sup",
      "hr",
      "details",
      "summary",
      "video",
      "source",
      "iframe",
      "colgroup",
      "col",
      "caption",
      "pre",
      "code",
      "span",
      "div",
    ],
    allowedAttributes: {
      "*": ["id", "class", "style", "title", "lang", "dir", "role", "aria-*"],
      a: ["href", "target", "rel", "name"],
      img: ["src", "srcset", "sizes", "alt", "title", "width", "height", "loading", "decoding"],
      video: ["src", "controls", "poster", "width", "height", "preload", "playsinline", "muted", "loop"],
      source: ["src", "type"],
      iframe: ["src", "width", "height", "title", "allow", "allowfullscreen", "frameborder", "loading", "referrerpolicy"],
      th: ["colspan", "rowspan", "scope"],
      td: ["colspan", "rowspan"],
      col: ["span", "width"],
      colgroup: ["span"],
      ol: ["start", "type"],
      code: ["class"],
      pre: ["class"],
    },
    allowedSchemes: ["http", "https", "mailto", "tel"],
    allowedSchemesByTag: { img: ["http", "https", "data"] },
    allowedIframeHostnames: [
      "www.youtube.com",
      "www.youtube-nocookie.com",
      "player.vimeo.com",
    ],
    transformTags: {
      ...(options.article ? { h1: "h2" } : {}),
      a: (tagName, attribs) => {
        const href = attribs.href || "";
        if (!href || (!href.startsWith("/") && !/^https?:\/\//i.test(href))) return { tagName, attribs };
        const site = "https://www.amandigitalsolutions.com";
        try {
          const url = new URL(href, site);
          const web = url.protocol === "https:" || url.protocol === "http:";
          const own = web && ["amandigitalsolutions.com", "www.amandigitalsolutions.com"].includes(url.hostname);
          const rel = new Set((attribs.rel || "").split(/\s+/).filter(Boolean));
          if (own && !href.startsWith("#")) {
            const redirects: Record<string, string> = {
              "/projects/the-musafir-diaries": "/projects/the-musafir-diaries-travel-website",
              "/projects/gr-pest-control": "/projects/gr-pests-control",
            };
            const path = url.pathname.replace(/\/+$/, "") || "/";
            if (redirects[path]) url.pathname = redirects[path];
            // Preserve sponsored/UGC qualifiers when present.
            if (options.article && !rel.has("sponsored") && !rel.has("ugc")) rel.delete("nofollow");
            const attrs: Record<string, string> = { ...attribs, href: url.pathname + url.search + url.hash };
            if (rel.size) attrs.rel = [...rel].join(" ");
            else delete attrs.rel;
            return { tagName, attribs: attrs };
          }
          if (web && !own) {
            rel.add("noopener"); rel.add("noreferrer");
            return { tagName, attribs: { ...attribs, rel: [...rel].join(" "), target: attribs.target ?? "_blank" } };
          }
        } catch {
          // The sanitizer's scheme checks still run for malformed URLs.
        }

        return { tagName, attribs };
      },
    },
  });

  return { html, jsonLd };
}
