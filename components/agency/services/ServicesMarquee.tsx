import { connectDB } from "@/lib/db/connect";
import Service from "@/models/Service";
import ServicesMarqueeTrack, { type MarqueeService } from "./ServicesMarqueeTrack";

export default async function ServicesMarquee() {
  try {
    await connectDB();

    const services = await Service.find({ published: true })
      .sort({ featured: -1, displayOrder: 1, createdAt: -1 })
      .limit(8)
      .select("title slug image ctaLink")
      .lean();

    const items: MarqueeService[] = services.map((service) => ({
      id: service._id.toString(),
      title: service.title,
      href: service.ctaLink || `/services/${service.slug}`,
      image: service.image?.url || null,
      imageAlt: service.image?.alt || service.title,
    }));

    if (items.length === 0) return null;

    return <ServicesMarqueeTrack services={items} />;
  } catch (error) {
    console.error("[ServicesMarquee] Unable to load published services:", error);
    return null;
  }
}
