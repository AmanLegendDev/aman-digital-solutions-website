import { cachePublicContent } from "./public-cache";
import { connectDB } from "@/lib/db/connect";
import Service from "@/models/Service";

export const getPublicServices = cachePublicContent("service-catalog", async () => {
  await connectDB();
  const rows = await Service.find({ published: true })
    .select("_id title slug heroEyebrow shortDescription category image icon startingPrice priceLabel ctaLabel ctaLink features featured displayOrder")
    .sort({ featured: -1, displayOrder: 1, createdAt: -1 })
    .lean();
  return rows.filter(row => row.title?.trim() && row.slug?.trim()).map(row => ({
    _id: String(row._id),
    title: row.title,
    slug: row.slug,
    heroEyebrow: row.heroEyebrow,
    shortDescription: row.shortDescription || "",
    category: row.category,
    image: row.image?.url ? {
      url: row.image.url, alt: row.image.alt || row.title, publicId: row.image.publicId,
    } : undefined,
    icon: row.icon,
    startingPrice: row.startingPrice,
    priceLabel: row.priceLabel,
    ctaLabel: row.ctaLabel,
    ctaLink: row.ctaLink,
    features: (row.features ?? []).map(feature => ({
      title: feature.title, description: feature.description, icon: feature.icon,
    })),
    featured: Boolean(row.featured),
    displayOrder: row.displayOrder ?? 0,
  }));
});

export function sortNavigationServices<T extends { displayOrder: number; title: string }>(services: T[]) {
  return [...services].sort((a,b) => a.displayOrder - b.displayOrder || a.title.localeCompare(b.title));
}
