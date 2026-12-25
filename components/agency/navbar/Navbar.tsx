import { settingsWhatsApp } from "@/lib/contact/links";
import { getPublicServices, sortNavigationServices } from "@/lib/content/services";
import { getSiteSettings } from "@/lib/site-settings/getSiteSettings";
import { getActiveOffer } from "@/lib/offers/getActiveOffer";

import NavbarClient from "./NavbarClient";

export default async function Navbar() {
  const [settings, offer, serviceRecords] = await Promise.all([
    getSiteSettings(),
    getActiveOffer(),
    getPublicServices(),
  ]);

  const siteName = settings?.siteName?.trim() || "Aman Digital Solutions";
  const tagline = settings?.tagline?.trim() || "Web Development & Digital Solutions";
  const logoUrl = settings?.logo?.url?.trim() || "/logo.png";
  const logoAlt = settings?.logo?.alt?.trim() || siteName;
  const whatsappUrl = settingsWhatsApp(settings);

  const services = sortNavigationServices(serviceRecords).map((service) => ({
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
      offer={offer}
      services={services}
    />
  );
}
