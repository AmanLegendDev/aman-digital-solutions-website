import { settingsWhatsApp } from "@/lib/contact/links";
import { getSiteSettings } from "@/lib/site-settings/getSiteSettings";
import { safeJsonLd } from "@/lib/seo/site-url";
import type { Metadata } from "next";

import { getPublicServices } from "@/lib/content/services";

import {
  getCollectionPageSchema,
  getItemListSchema,
} from "@/lib/seo/schema";

import ServicesPageClient from "@/components/services/ServicesPageClient";
import Navbar from "@/components/agency/navbar/Navbar";
import Footer from "@/components/agency/footer/Footer";
import { serviceFAQSchema } from "@/components/services/ServicesFAQSection";

import { SITE_URL } from "@/lib/seo/site-url";

export const metadata: Metadata = {
 title:
  "Web Development & Digital Solutions Services",

 description:
  "Explore web development, e-commerce, web applications, SEO and digital solutions from Aman Digital Solutions, serving businesses in Shimla, Himachal Pradesh, across India and beyond.",

  alternates: {
    canonical: "/services",
  },

  openGraph: {
    title:
      "Web Development & Digital Solutions Services | Aman Digital Solutions",

    description:
      "Explore modern web development, e-commerce, SEO, Web applications and business solutions from Aman Digital Solutions.",

   url: `${SITE_URL}/services`,

    type: "website",
  },

  twitter: {
    card: "summary_large_image",

    title:
      "Web Development & Digital Solutions Services | Aman Digital Solutions",

    description:
      "Modern websites, web applications, e-commerce, SEO and business solutions for businesses worldwide.",
  },

  robots: {
    index: true,
    follow: true,
  },
};

export const revalidate = 300;

export default async function ServicesPage() {
  const services = await getPublicServices();
  const whatsappUrl = settingsWhatsApp(await getSiteSettings(), "Hi Aman, I would like to discuss a project.");

  const mapService = (
    service: (typeof services)[number]
  ) => ({
    id: String(service._id),

    title: service.title,

    slug: service.slug,

    heroEyebrow:
      service.heroEyebrow,

    shortDescription:
      service.shortDescription,

    category:
      service.category,

    image: service.image
      ? {
          url: service.image.url,
          alt: service.image.alt,
        }
      : undefined,

    startingPrice:
      service.startingPrice,

    priceLabel:
      service.priceLabel,

    ctaLabel:
      service.ctaLabel,

    features:
      service.features.map(
        (feature) => ({
          title:
            feature.title,

          description:
            feature.description,

          icon:
            feature.icon,
        })
      ),
  });

  const featuredServices =
    services
      .filter(
        (service) =>
          service.featured
      )
      .map(mapService);

  const allServices =
    services
      .filter(
        (service) =>
          !service.featured
      )
      .map(mapService);


      const servicesUrl = `${SITE_URL}/services`;

const serviceItems = services.map((service) => ({
  name: service.title,
  url: `${servicesUrl}/${service.slug}`,
  ...(service.image?.url
    ? {
        image: service.image.url,
      }
    : {}),
  description: service.shortDescription,
}));

const servicesItemList = getItemListSchema({
  id: `${servicesUrl}#itemlist`,
  name: "Aman Digital Solutions Services",
  url: servicesUrl,
  items: serviceItems,
});

const servicesCollection = getCollectionPageSchema({
  url: servicesUrl,
  name:
    "Web Development & Digital Solutions Services | Aman Digital Solutions",
  description:
  "Explore web development, e-commerce, web applications, SEO and digital solutions from Aman Digital Solutions for businesses in Shimla, Himachal Pradesh, across India and beyond.",
  itemListId: `${servicesUrl}#itemlist`,
});

  return (
    <>
      <Navbar />

      <script
  type="application/ld+json"
  dangerouslySetInnerHTML={{
    __html: safeJsonLd({
      "@context": "https://schema.org",
      "@graph": [
        servicesCollection,
        servicesItemList,
         serviceFAQSchema,
      ],
    }),
  }}
/>

      <main id="main-content">
        <ServicesPageClient
          whatsappUrl={whatsappUrl}
          servicesCount={
            services.length
          }
          featuredServices={
            featuredServices
          }
          allServices={
            allServices
          }
        />
      </main>

      <Footer />
    </>
  );
}