import { safeJsonLd } from "@/lib/seo/site-url";
import type { Metadata } from "next";
import Link from "next/link";
import { cache } from "react";
import { notFound } from "next/navigation";
import { Types } from "mongoose";

import { connectDB } from "@/lib/db/connect";
import Location from "@/models/Location";
import "@/models/Service";

import LocationDetailPage, {
  type LocationDetailData,
} from "@/components/locations/detail/LocationDetailPage";

import Navbar from "@/components/agency/navbar/Navbar";
import Footer from "@/components/agency/footer/Footer";

import BreadcrumbSchema from "@/components/seo/BreadcrumbSchema";

/* =========================================================
   SITE CONFIG
========================================================= */

import { SITE_URL } from "@/lib/seo/site-url";

/* =========================================================
   PARAMS
========================================================= */

type LocationPageProps = {
  params: Promise<{
    slug: string;
  }>;
};

/* =========================================================
   POPULATED SERVICE TYPE
========================================================= */

type PopulatedLocationService = {
  _id: Types.ObjectId;

  title: string;

  slug: string;

  shortDescription?: string;

  category?: string;
};

/* =========================================================
   LOCATION TYPE
========================================================= */

type PopulatedLocation = {
  name: string;

  slug: string;

  shortDescription: string;

  description: string;

  image?: {
    url: string;
    publicId?: string;
    alt?: string;
  };

  address?: string;

  city: string;

  state?: string;

  country: string;

  postalCode?: string;

  latitude?: number;

  longitude?: number;

  phone?: string;

  email?: string;

  mapUrl?: string;

  services?: PopulatedLocationService[];

  seoTitle?: string;

  seoDescription?: string;

  canonicalUrl?: string;

  ogTitle?: string;

  ogDescription?: string;

  ogImage?: {
    url: string;
    publicId?: string;
    alt?: string;
  };
};

/* =========================================================
   FETCH LOCATION
========================================================= */

const getLocationBySlug = cache(
  async (
    slug: string
  ): Promise<PopulatedLocation | null> => {
    await connectDB();

    const location =
      await Location.findOne({
        slug: slug.toLowerCase(),
        published: true,
      })
        .populate({
          path: "services",
          select:
            "_id title slug shortDescription category",
        })
        .lean();

    if (!location) {
      return null;
    }

    return location as unknown as PopulatedLocation;
  }
);

/* =========================================================
   METADATA
========================================================= */

export async function generateMetadata({
  params,
}: LocationPageProps): Promise<Metadata> {
  const { slug } = await params;

  const location =
    await getLocationBySlug(slug);

  if (!location) {
    return {
      title:
        "Location Not Found | Aman Digital Solutions",

      description:
        "The requested location could not be found.",

      robots: {
        index: false,
        follow: false,
      },
    };
  }

  const title =
    (location.seoTitle?.trim() === "Website Development Company in Shimla, Himachal | Aman Digital Solutions"
      ? "Website Development in Shimla | Aman Digital Solutions"
      : location.seoTitle?.trim()) ||
    `Web Development in ${location.name} | Aman Digital Solutions`;

  const description =
    location.seoDescription?.trim() ||
    location.shortDescription;

  /*
   * Canonical is generated from the actual route.
   * DB canonicalUrl is intentionally not trusted here.
   */
  const canonical =
    `${SITE_URL}/locations/${location.slug}`;

  const ogTitle =
    location.ogTitle?.trim() ||
    title;

  const ogDescription =
    location.ogDescription?.trim() ||
    description;

  const ogImage =
    location.ogImage?.url ||
    location.image?.url;

  const ogImageAlt =
    location.ogImage?.alt ||
    location.image?.alt ||
    `${location.name} - Aman Digital Solutions`;

  return {
    title,

    description,

    alternates: {
      canonical,
    },

    openGraph: {
      title: ogTitle,

      description: ogDescription,

      url: canonical,

      type: "website",

      siteName:
        "Aman Digital Solutions",

      locale: "en_IN",

      ...(ogImage
        ? {
            images: [
              {
                url: ogImage,
                alt: ogImageAlt,
              },
            ],
          }
        : {}),
    },

    twitter: {
      card:
        "summary_large_image",

      title: ogTitle,

      description: ogDescription,

      ...(ogImage
        ? {
            images: [ogImage],
          }
        : {}),
    },

    robots: {
      index: true,
      follow: true,

      googleBot: {
        index: true,
        follow: true,
        "max-image-preview": "large",
        "max-snippet": -1,
        "max-video-preview": -1,
      },
    },
  };
}

/* =========================================================
   REVALIDATION
========================================================= */

export const revalidate = 3600;

/* =========================================================
   PAGE
========================================================= */

export default async function LocationPage({
  params,
}: LocationPageProps) {
  const { slug } = await params;

  const location =
    await getLocationBySlug(slug);

  if (!location) {
    notFound();
  }

  /* =======================================================
     URL
  ======================================================== */

  const locationUrl =
    `${SITE_URL}/locations/${location.slug}`;

  /* =======================================================
     SEO VALUES
  ======================================================== */

  const seoTitle =
    (location.seoTitle?.trim() === "Website Development Company in Shimla, Himachal | Aman Digital Solutions"
      ? "Website Development in Shimla | Aman Digital Solutions"
      : location.seoTitle?.trim()) ||
    `Web Development in ${location.name} | Aman Digital Solutions`;

  const seoDescription =
    location.seoDescription?.trim() ||
    location.shortDescription;

  const primaryImage =
    location.ogImage?.url ||
    location.image?.url;

  const primaryImageAlt =
    location.ogImage?.alt ||
    location.image?.alt ||
    `${location.name} - Aman Digital Solutions`;

  /* =======================================================
     SERVICES
  ======================================================== */

  const services =
    location.services || [];

  /* =======================================================
     LOCATION STRUCTURED DATA
  ======================================================== */

  const locationSchema = {
    "@type": "Place",

    "@id":
      `${locationUrl}#place`,

    name:
      location.name,

    description:
      location.description ||
      location.shortDescription,

    url:
      locationUrl,

    ...(location.address ||
    location.city ||
    location.state ||
    location.country
      ? {
          address: {
            "@type":
              "PostalAddress",

            ...(location.address
              ? {
                  streetAddress:
                    location.address,
                }
              : {}),

            ...(location.city
              ? {
                  addressLocality:
                    location.city,
                }
              : {}),

            ...(location.state
              ? {
                  addressRegion:
                    location.state,
                }
              : {}),

            ...(location.postalCode
              ? {
                  postalCode:
                    location.postalCode,
                }
              : {}),

            ...(location.country
              ? {
                  addressCountry:
                    location.country,
                }
              : {}),
          },
        }
      : {}),

    ...(typeof location.latitude ===
      "number" &&
    typeof location.longitude ===
      "number"
      ? {
          geo: {
            "@type":
              "GeoCoordinates",

            latitude:
              location.latitude,

            longitude:
              location.longitude,
          },
        }
      : {}),

    ...(location.phone
      ? {
          telephone:
            location.phone,
        }
      : {}),

    ...(location.email
      ? {
          email:
            location.email,
        }
      : {}),

    ...(primaryImage
      ? {
          image: {
            "@type":
              "ImageObject",

            url:
              primaryImage,

            caption:
              primaryImageAlt,
          },
        }
      : {}),
  };

  /* =======================================================
     SERVICE ITEM LIST
  ======================================================== */

  const serviceItemList =
    services.length > 0
      ? {
          "@type": "ItemList",

          "@id":
            `${locationUrl}#services`,

          name:
            `Services in ${location.name}`,

          numberOfItems:
            services.length,

          itemListOrder:
            "https://schema.org/ItemListOrderAscending",

          itemListElement:
            services.map(
              (service, index) => ({
                "@type":
                  "ListItem",

                position:
                  index + 1,

                name:
                  service.title,

                url:
                  `${SITE_URL}/services/${service.slug}`,
              })
            ),
        }
      : null;

  /* =======================================================
     WEBPAGE SCHEMA
  ======================================================== */

  const webPageSchema = {
    "@type": "WebPage",

    "@id":
      `${locationUrl}#webpage`,

    url:
      locationUrl,

    name:
      seoTitle,

    description:
      seoDescription,

    isPartOf: {
      "@id":
        `${SITE_URL}/#website`,
    },

    mainEntity: {
      "@id":
        `${locationUrl}#place`,
    },

    ...(services.length > 0
      ? {
          about: services.map(
            (service) => ({
              "@type":
                "Service",

              name:
                service.title,

              url:
                `${SITE_URL}/services/${service.slug}`,
            })
          ),
        }
      : {}),

    breadcrumb: {
      "@id":
        `${locationUrl}#breadcrumb`,
    },
  };

  /* =======================================================
     BREADCRUMB SCHEMA
  ======================================================== */

  const breadcrumbSchema = {
    "@type":
      "BreadcrumbList",

    "@id":
      `${locationUrl}#breadcrumb`,

    itemListElement: [
      {
        "@type":
          "ListItem",

        position: 1,

        name:
          "Home",

        item:
          SITE_URL,
      },

      {
        "@type":
          "ListItem",

        position: 2,

        name:
          "Locations",

        item:
          `${SITE_URL}/locations`,
      },

      {
        "@type":
          "ListItem",

        position: 3,

        name:
          location.name,

        item:
          locationUrl,
      },
    ],
  };

  /* =======================================================
     COMBINED STRUCTURED DATA
  ======================================================== */

  const structuredData = {
    "@context":
      "https://schema.org",

    "@graph": [
      locationSchema,

      webPageSchema,

      ...(serviceItemList
        ? [serviceItemList]
        : []),

      breadcrumbSchema,
    ],
  };

  /* =======================================================
     SERIALIZE DATA
  ======================================================== */

  const locationData:
    LocationDetailData = {
      name:
        location.name,

      slug:
        location.slug,

      shortDescription:
        location.shortDescription,

      description:
        location.description,

      image:
        location.image
          ? {
              url:
                location.image.url,

              publicId:
                location.image.publicId ||
                undefined,

              alt:
                location.image.alt ||
                location.name,
            }
          : undefined,

      address:
        location.address ||
        undefined,

      city:
        location.city,

      state:
        location.state ||
        undefined,

      country:
        location.country,

      postalCode:
        location.postalCode ||
        undefined,

      latitude:
        location.latitude ??
        undefined,

      longitude:
        location.longitude ??
        undefined,

      phone:
        location.phone ||
        undefined,

      email:
        location.email ||
        undefined,

      mapUrl:
        location.mapUrl ||
        undefined,

      services:
        services.map(
          (service) => ({
            _id:
              String(service._id),

            title:
              service.title,

            slug:
              service.slug,

            shortDescription:
              service.shortDescription ||
              undefined,

            category:
              service.category ||
              undefined,
          })
        ),
    };

  /* =======================================================
     RENDER
  ======================================================== */

  return (
    <>
      {/* =================================================
          NAVBAR
      ================================================= */}

      <Navbar />

      {/* =================================================
          STRUCTURED DATA
      ================================================= */}

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html:
            safeJsonLd(
              structuredData
            ),
        }}
      />

      {/* =================================================
          BREADCRUMB SCHEMA
      ================================================= */}

      <BreadcrumbSchema
        items={[
          {
            name:
              "Home",

            url:
              "/",
          },

          {
            name:
              "Locations",

            url:
              "/locations",
          },

          {
            name:
              location.name,

            url:
              `/locations/${location.slug}`,
          },
        ]}
      />

      {/* =================================================
          SEMANTIC BREADCRUMB
      ================================================= */}

      <nav
        aria-label="Breadcrumb"
        className="sr-only"
      >
        <ol>
          <li>
            <Link href="/">
              Home
            </Link>
          </li>

          <li>
            <Link href="/locations">
              Locations
            </Link>
          </li>

          <li aria-current="page">
            {location.name}
          </li>
        </ol>
      </nav>

      {/* =================================================
          LOCATION DETAIL
      ================================================= */}

      <main id="main-content">
        <LocationDetailPage
          location={locationData}
        />
      </main>

      {/* =================================================
          FOOTER
      ================================================= */}

      <Footer />
    </>
  );
}