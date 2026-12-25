import { getPublicServices } from "@/lib/content/services";
import ServicesMarqueeTrack, { type MarqueeService } from "./ServicesMarqueeTrack";

export default async function ServicesMarquee() {
  try {
    const services = (await getPublicServices()).slice(0, 8);

    const items: MarqueeService[] = services.map((service) => ({
      id: service._id.toString(),
      title: service.title,
      href: `/services/${service.slug}`,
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
