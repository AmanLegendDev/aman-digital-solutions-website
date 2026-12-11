import { connectDB } from "@/lib/db/connect";
import { getSiteSettings } from "@/lib/site-settings/getSiteSettings";
import { getActiveOffer } from "@/lib/offers/getActiveOffer";
import Service from "@/models/Service";

import NavbarClient from "./NavbarClient";

export default async function Navbar() {
  // Establish the MongoDB connection before running any navbar queries.
  // These reads run in parallel below, so the connection must be ready first.
  await connectDB();

  const [settings, offer, serviceRecords] = await Promise.all([
    getSiteSettings(),
    getActiveOffer(),
    Service.find({ published: true })
      .sort({ displayOrder: 1, title: 1 })
      .select("title slug category shortDescription")
      .lean(),
  ]);

  const siteName =
    settings?.siteName?.trim() ||
    "Aman Digital Solutions";

  const tagline =
    settings?.tagline?.trim() ||
    "Web Development & Digital Solutions";

  const logoUrl =
    settings?.logo?.url?.trim() ||
    "/logo.png";

  const logoAlt =
    settings?.logo?.alt?.trim() ||
    siteName;

  const whatsappNumber =
    settings?.whatsappNumber?.trim() ||
    settings?.contact?.whatsapp?.trim();

  const whatsappUrl = whatsappNumber
    ? `https://wa.me/${whatsappNumber.replace(/\\D/g, "")}`
    : undefined;

  const services = serviceRecords.map((service) => ({
    title: service.title,
    slug: service.slug,
    category: service.category,
    shortDescription: service.shortDescription,
  }));

  return (
    <NavbarClient
      siteName={siteName}
      tagline={tagline}
      logoUrl={logoUrl}
      logoAlt={logoAlt}
      whatsappUrl={whatsappUrl}
      offer={offer!}
      services={services}
    />
  );
}
