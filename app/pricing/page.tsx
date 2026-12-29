import Link from "next/link";
import { safeJsonLd } from "@/lib/seo/site-url";
import type { Metadata } from "next";

import { connectDB } from "@/lib/db/connect";
import PricingPlan from "@/models/PricingPlan";
import Service from "@/models/Service";
import { serviceQuoteLink } from "@/lib/services/quote-link";

import PricingPageClient from "@/components/pricing/PricingPageClient";
import type { PricingPlanCardData } from "@/components/pricing/PricingPlanCard";

import Navbar from "@/components/agency/navbar/Navbar";
import Footer from "@/components/agency/footer/Footer";

/* =========================================================
   SITE CONFIG
========================================================= */

import { SITE_URL } from "@/lib/seo/site-url";

/* =========================================================
   REVALIDATION
========================================================= */

export const revalidate = 3600;

/* =========================================================
   METADATA
========================================================= */

export const metadata: Metadata = {
  title:
    "Website Pricing & Monthly Support | Aman Digital Solutions",

  description:
    "Compare one-time website and e-commerce builds with monthly SEO and support plans. Review starting prices, included features and request a written quote.",

  alternates: {
    canonical:
      `${SITE_URL}/pricing`,
  },

  openGraph: {
    title:
      "Website Pricing & Monthly Support | Aman Digital Solutions",

    description:
      "Explore transparent pricing for websites, e-commerce, business systems and digital solutions.",

    url:
      `${SITE_URL}/pricing`,

    type:
      "website",

    siteName:
      "Aman Digital Solutions",

    locale:
      "en_IN",
  },

  twitter: {
    card:
      "summary_large_image",

    title:
      "Website Pricing & Monthly Support | Aman Digital Solutions",

    description:
      "Transparent pricing for professional websites, e-commerce and digital solutions.",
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

/* =========================================================
   FETCH PRICING PLANS
========================================================= */

async function getPricingPlans(): Promise<
  PricingPlanCardData[]
> {
  await connectDB();

  const plans = await PricingPlan.find({
    isPublished: true,
  })
    .select(
      "_id name slug shortDescription price currency pricePrefix priceSuffix pricingType billingPeriod features serviceId ctaText ctaLink isFeatured featuredLabel displayOrder"
    )
    .sort({
      isFeatured: -1,
      displayOrder: 1,
      createdAt: 1,
    })
    .lean();

  const services = await Service.find({ _id: { $in: plans.flatMap(plan => plan.serviceId ? [plan.serviceId] : []) }, published: true }).select("_id slug").lean();
  const slugs = new Map(services.map(service => [String(service._id), service.slug]));
  return plans.map((plan) => ({
    _id:
      String(plan._id),

    name:
      plan.name,

    slug:
      plan.slug,

    shortDescription:
      plan.shortDescription,

    price:
      plan.price !== undefined
        ? plan.price
        : undefined,

    currency:
      plan.currency,

    pricePrefix:
      plan.pricePrefix ||
      undefined,

    priceSuffix:
      plan.priceSuffix ||
      undefined,

    pricingType:
      plan.pricingType,

    billingPeriod:
      plan.billingPeriod,

    features:
      Array.isArray(plan.features)
        ? plan.features
        : [],

    ctaText:
      plan.ctaText,

    ctaLink:
      serviceQuoteLink(plan.ctaLink, slugs.get(String(plan.serviceId))),

    isFeatured:
      Boolean(plan.isFeatured),

    featuredLabel:
      plan.featuredLabel ||
      undefined,

    displayOrder:
      plan.displayOrder,
  }));
}

/* =========================================================
   WEB PAGE STRUCTURED DATA
========================================================= */

function createWebPageSchema() {
  return {
    "@context":
      "https://schema.org",

    "@type":
      "WebPage",

    "@id":
      `${SITE_URL}/pricing#webpage`,

    url:
      `${SITE_URL}/pricing`,

    name:
      "Website Pricing & Monthly Support | Aman Digital Solutions",

    description:
      "Transparent pricing for professional websites, e-commerce stores, business systems and digital solutions.",

    isPartOf: {
      "@id":
        `${SITE_URL}/#website`,
    },

    breadcrumb: {
      "@id":
        `${SITE_URL}/pricing#breadcrumb`,
    },
  };
}

/* =========================================================
   BREADCRUMB STRUCTURED DATA
========================================================= */

function createBreadcrumbSchema() {
  return {
    "@context":
      "https://schema.org",

    "@type":
      "BreadcrumbList",

    "@id":
      `${SITE_URL}/pricing#breadcrumb`,

    itemListElement: [
      {
        "@type":
          "ListItem",

        position:
          1,

        name:
          "Home",

        item:
          SITE_URL,
      },

      {
        "@type":
          "ListItem",

        position:
          2,

        name:
          "Pricing",

        item:
          `${SITE_URL}/pricing`,
      },
    ],
  };
}

/* =========================================================
   COLLECTION PAGE STRUCTURED DATA
========================================================= */

function createCollectionPageSchema(
  plans: PricingPlanCardData[]
) {
  const itemListElement = plans.map(
    (plan, index) => ({
      "@type":
        "ListItem",

      position:
        index + 1,

      name:
        plan.name,

      url:
        `${SITE_URL}/pricing#${plan.slug}`,
    })
  );

  return {
    "@context":
      "https://schema.org",

    "@type":
      "CollectionPage",

    "@id":
      `${SITE_URL}/pricing#collection`,

    url:
      `${SITE_URL}/pricing`,

    name:
      "Website Pricing & Monthly Support | Aman Digital Solutions",

    description:
      "Explore pricing for website development, e-commerce, custom web applications, digital marketing, business automation and website support.",

    isPartOf: {
      "@id":
        `${SITE_URL}/#website`,
    },

    mainEntity: {
      "@type":
        "ItemList",

      "@id":
        `${SITE_URL}/pricing#itemlist`,

      itemListOrder:
        "https://schema.org/ItemListOrderAscending",

      numberOfItems:
        plans.length,

      itemListElement,
    },

    breadcrumb: {
      "@id":
        `${SITE_URL}/pricing#breadcrumb`,
    },
  };
}

/* =========================================================
   PAGE
========================================================= */

export default async function PricingPage() {
  const plans =
    await getPricingPlans();

  /* =======================================================
     STRUCTURED DATA
  ======================================================= */

  const webPageSchema =
    createWebPageSchema();

  const breadcrumbSchema =
    createBreadcrumbSchema();

  const collectionPageSchema =
    createCollectionPageSchema(plans);

  return (
    <>
      {/* =================================================
          NAVBAR
      ================================================= */}

      <Navbar />

      {/* =================================================
          WEBPAGE SCHEMA
      ================================================= */}

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html:
            safeJsonLd(
              webPageSchema
            ),
        }}
      />

      {/* =================================================
          COLLECTION PAGE SCHEMA
      ================================================= */}

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html:
            safeJsonLd(
              collectionPageSchema
            ),
        }}
      />

      {/* =================================================
          BREADCRUMB SCHEMA
      ================================================= */}

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html:
            safeJsonLd(
              breadcrumbSchema
            ),
        }}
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

          <li aria-current="page">
            Pricing
          </li>
        </ol>
      </nav>

      {/* =================================================
          MAIN CONTENT
      ================================================= */}

      <main id="main-content">
        <PricingPageClient
          plans={plans}
        />
      </main>

      {/* =================================================
          FOOTER
      ================================================= */}

      <Footer />
    </>
  );
}