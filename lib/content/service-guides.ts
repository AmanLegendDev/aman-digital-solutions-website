import { cachePublicContent } from "./public-cache";
import { connectDB } from "@/lib/db/connect";
import Blog from "@/models/Blog";

const GUIDE_SLUGS: Record<string, string[]> = {
  "website-development": ["how-many-pages-should-a-small-business-website-have", "questions-to-ask-before-hiring-website-developer-shimla", "how-long-does-it-take-to-build-a-business-website"],
  "e-commerce-website-development": ["how-to-build-an-e-commerce-website-that-actually-helps-your-business-sell", "how-long-to-build-ecommerce-website-india"],
  "custom-web-application-development": ["mechanic-website-design-workshops-mobile-mechanics", "travel-website-design-essential-pages-features"],
  "seo-search-growth": ["how-local-businesses-in-shimla-can-get-found-on-google", "what-to-do-after-launching-a-website-90-day-growth-plan", "why-website-is-not-generating-leads"],
  "digital-marketing-lead-generation": ["why-your-business-website-gets-visitors-but-no-enquiries", "why-website-is-not-generating-leads", "what-to-do-after-launching-a-website-90-day-growth-plan"],
  "business-automation-workflow-systems": ["mechanic-website-design-workshops-mobile-mechanics", "travel-website-design-essential-pages-features"],
  "website-maintenance-support": ["website-maintenance-checklist-small-business-india", "website-maintenance-cost-in-india-for-2027-monthly-plans-amc-hidden-charges", "website-maintenance-vs-redesign-small-business"],
  "uiux-design-conversion-optimization": ["why-your-business-website-gets-visitors-but-no-enquiries", "why-website-is-not-generating-leads", "small-business-website-checklist-2027"],
  "web-hosting-deployment-management": ["what-to-do-after-launching-a-website-90-day-growth-plan", "website-maintenance-checklist-small-business-india"],
};

const getGuides = cachePublicContent("service-guides", async () => {
  await connectDB();
  const slugs = [...new Set(Object.values(GUIDE_SLUGS).flat())];
  const rows = await Blog.find({ slug: { $in: slugs }, published: true, publishedAt: { $lte: new Date() } })
    .select("slug title excerpt -_id").lean();
  return rows.map(({ slug, title, excerpt }) => ({ slug, title, excerpt }));
});

export async function getServiceGuides(slug: string) {
  const slugs = GUIDE_SLUGS[slug] ?? [];
  if (!slugs.length) return [];
  const rows = new Map((await getGuides()).map(row => [row.slug, row]));
  return slugs.flatMap(key => { const row = rows.get(key); return row ? [row] : []; });
}
