/** Targeted, idempotent CMS improvements. Only known public records/fields. */
export const SERVICE_METADATA: Record<string, [string, string]> = {
  "website-development": ["Business Website Development", "Explore website development scope, CMS options, enquiry forms, pricing and handover. Discuss a tailored business website and request a written quote."],
  "e-commerce-website-development": ["E-commerce Website Development", "Build an online store with product categories, checkout, payment integration and order management. Discuss your store requirements and request a scoped quote."],
  "custom-web-application-development": ["Custom Web Application Development", "Explore custom web apps, admin dashboards, booking systems, access control and business workflows. Discuss your requirements and request a scoped quote."],
  "seo-search-growth": ["SEO & Organic Search Growth", "Improve search visibility with technical SEO, on-page optimization, local search and Search Console-led improvements. Explore monthly SEO support."],
  "digital-marketing-lead-generation": ["Digital Marketing & Lead Generation", "Explore campaign planning, landing-page journeys, tracking and monthly digital marketing management. Discuss your goals and separate advertising budget."],
  "business-automation-workflow-systems": ["Business Automation & Workflow Systems", "Explore enquiry routing, notifications, task flows, dashboards and supported integrations. Discuss automation requirements for your business."],
  "website-maintenance-support": ["Website Maintenance & Support", "Explore monthly website maintenance, content updates, routine checks and technical support. Compare support plans and request a defined scope."],
  "uiux-design-conversion-optimization": ["UI/UX Design & Conversion Optimization", "Improve website and application layouts, navigation, responsive design and customer journeys. Discuss interface design and conversion-focused improvements."],
  "web-hosting-deployment-management": ["Web Hosting & Deployment Management", "Plan a website launch with domain and DNS setup, SSL, production configuration and post-launch checks. Discuss hosting and deployment requirements."],
};

export const SERVICE_FAQS: Record<string, string[]> = {
  "digital-marketing-lead-generation": ["is-advertising-budget-included-in-digital-marketing-fees", "will-you-guarantee-website-uptime-leads-or-sales"],
  "business-automation-workflow-systems": ["what-is-a-custom-web-application", "can-you-integrate-third-party-tools-and-services-into-my-website", "can-you-build-custom-features-for-my-website", "do-you-offer-custom-pricing-for-web-applications-and-business-systems"],
  "website-maintenance-support": ["do-you-provide-website-maintenance-after-the-support-period", "what-is-included-in-the-30-day-post-launch-support-period", "can-you-redesign-or-improve-my-existing-website", "will-you-guarantee-website-uptime-leads-or-sales"],
  "uiux-design-conversion-optimization": ["can-you-redesign-or-improve-my-existing-website", "will-my-website-work-properly-on-mobile-phones-and-tablets"],
  "web-hosting-deployment-management": ["are-domain-name-and-hosting-costs-included-in-the-website-price", "will-you-help-me-after-the-website-is-handed-over", "how-do-you-handle-client-passwords-and-access-credentials", "will-you-guarantee-website-uptime-leads-or-sales"],
};

export const HOME_METADATA = {
  seoTitle: "Aman Digital Solutions | Websites, Stores & Web Apps",
  seoDescription: "Explore business websites, online stores and booking systems built by Aman Digital Solutions. See project examples, compare pricing and request a scoped quote.",
};

/** Deliberately preserve untouched HTML, scripts (including JSON-LD), comments,
 * external links, existing anchors, attributes and editor markup. */
export function refreshArticleHtml(html: string): string {
  return html.replace(/<!--[\s\S]*?-->|<(script|style|pre|code)\b[^>]*>[\s\S]*?<\/\1\s*>|<\/?h1(?=[\s>])[^>]*>|<a\b(?:[^"'<>]|"[^"]*"|'[^']*')*>/gi, (tag) => {
    if (/^<\/?h1(?=[\s>])/i.test(tag)) return tag.replace(/^(<\/?)[hH]1/, "$1h2");
    if (!/^<a\b/i.test(tag)) return tag;
    const href = tag.match(/\s+href\s*=\s*(["'])(.*?)\1/i)?.[2];
    if (!href || (!href.startsWith("/") && !/^https?:\/\//i.test(href)) || href.startsWith("//")) return tag;
    let url: URL;
    try { url = new URL(href, "https://www.amandigitalsolutions.com"); } catch { return tag; }
    if (!["amandigitalsolutions.com", "www.amandigitalsolutions.com"].includes(url.hostname)) return tag;
    const aliases: Record<string, string> = {
      "/projects/gr-pest-control": "/projects/gr-pests-control",
      "/projects/the-musafir-diaries": "/projects/the-musafir-diaries-travel-website",
    };
    // Keep query/hash and URL format; only aliases verified by the routing layer.
    const path = url.pathname.replace(/\/$/, "");
    const nextPath = aliases[path];
    let result = nextPath ? tag.replace(/(\s+href\s*=\s*)(["'])(.*?)\2/i, (_m, attr: string, quote: string, value: string) => attr + quote + value.replace(path, nextPath) + quote) : tag;
    result = result.replace(/(\s+rel\s*=\s*)(["'])(.*?)\2/i, (_m, attr: string, quote: string, value: string) => {
      const tokens = value.split(/\s+/).filter(token => token && token.toLowerCase() !== "nofollow");
      return tokens.length ? attr + quote + tokens.join(" ") + quote : "";
    });
    return result;
  });
}
