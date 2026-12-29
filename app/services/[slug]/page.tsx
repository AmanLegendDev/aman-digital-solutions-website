import Link from "next/link";
import { resolveProjectClassification } from "@/lib/ami/classification";
import { safeJsonLd } from "@/lib/seo/site-url";
import { cache } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { connectDB } from "@/lib/db/connect";
import { sanitizeBlogContent } from "@/lib/security/sanitize-blog-html";
import type { IService } from "@/models/Service";

import FAQ from "@/models/FAQ";
import Project from "@/models/Project";
import Service from "@/models/Service";

import ServiceDetailPage from "@/components/services/detail/ServiceDetailPage";
import BreadcrumbSchema from "@/components/seo/BreadcrumbSchema";

import Navbar from "@/components/agency/navbar/Navbar";
import Footer from "@/components/agency/footer/Footer";

import { getWebPageSchema } from "@/lib/seo/schema";

import { SITE_URL } from "@/lib/seo/site-url";

export const revalidate = 3600;

type PageProps = {
  params: Promise<{
    slug: string;
  }>;
};

const getServiceBySlug = cache(async (
  slug: string
): Promise<IService | null> => {
  await connectDB();

  const service = await Service.findOne({
    slug: slug.toLowerCase(),
    published: true,
  }).lean<IService>();

  return service;
});

function getServiceSeo(service: IService) {
  const storedTitle = service.seoTitle?.trim();
  const title = storedTitle === "Website Development Company in Shimla | Aman Digital"
    ? "Business Website Development | Aman Digital Solutions"
    : (storedTitle || service.title).replace(/\| Aman Digital$/, "| Aman Digital Solutions");

  const description = storedTitle === "Website Development Company in Shimla | Aman Digital"
    ? "Explore website development scope, CMS options, enquiry forms, pricing and handover. Discuss a tailored business website and request a written quote."
    : service.seoDescription?.trim() || service.shortDescription;

  return { title, description };
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;

  const service = await getServiceBySlug(slug);

  if (!service) {
    return {
      title: "Service Not Found",
      description:
        "The requested service could not be found.",
      robots: {
        index: false,
        follow: false,
      },
    };
  }

  const { title, description } = getServiceSeo(service);
  const storedTitle = service.seoTitle?.trim();

  const canonical =
    `${SITE_URL}/services/${service.slug}`;

  const ogTitle = storedTitle === "Website Development Company in Shimla | Aman Digital" ? title : service.ogTitle?.trim() || title;

  const ogDescription = storedTitle === "Website Development Company in Shimla | Aman Digital" ? description : service.ogDescription?.trim() || description;

  const ogImage =
    service.ogImage?.url ||
    service.image?.url || SITE_URL + "/og-image.png";

  return {
    title,

    description,

    alternates: {
      canonical,
    },

    openGraph: {
      type: "website",
      locale: "en_IN",
      siteName: "Aman Digital Solutions",
      title: ogTitle,
      description: ogDescription,
      url: canonical,

      ...(ogImage
        ? {
            images: [
              {
                url: ogImage,
                alt:
                  service.ogImage?.alt ||
                  service.image?.alt ||
                  service.title,
              },
            ],
          }
        : {}),
    },

    twitter: {
      card: "summary_large_image",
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

export default async function ServicePage({
  params,
}: PageProps) {
  const { slug } = await params;

  const service =
    await getServiceBySlug(slug);

  if (!service) {
    notFound();
  }

  /*
   * =========================================================
   * RELATED CONTENT IDS
   * =========================================================
   */

  const faqIds =
    service.faqIds ?? [];

  const projectIds =
    service.projectIds ?? [];

  /*
   * =========================================================
   * RELATED SERVICES
   * =========================================================
   *
   * Prefer services from the same category while:
   * - excluding the current service
   * - showing published services only
   * - keeping the section lightweight
   */

  const relatedServiceDocuments =
    await Service.find({
      published: true,
      slug: {
        $ne: service.slug,
      },
      category: service.category,
    })
      .sort({
        featured: -1,
        displayOrder: 1,
        createdAt: -1,
      })
      .limit(3)
      .select(
        "_id title slug shortDescription category image"
      )
      .lean();

  /*
   * =========================================================
   * RELATED FAQS + PROJECTS
   * =========================================================
   */

  const [
    faqDocuments,
    projectDocuments,
  ] = await Promise.all([
    faqIds.length
      ? FAQ.find({
          _id: {
            $in: faqIds,
          },
          published: true,
        })
          .select(
            "_id question slug answer displayOrder"
          )
          .sort({
            displayOrder: 1,
          })
          .lean()
      : [],

    projectIds.length
      ? Project.find({
          _id: {
            $in: projectIds,
          },
          published: true,
        })
          .select(
            "_id title slug shortDescription industry coverImage displayOrder classification"
          )
          .sort({
            displayOrder: 1,
          })
          .lean()
      : [],
  ]);

  /*
   * =========================================================
   * RELATED SERVICES DATA
   * =========================================================
   */

  const relatedServices =
    relatedServiceDocuments.map(
      (relatedService) => ({
        id: String(
          relatedService._id
        ),

        title:
          relatedService.title,

        slug:
          relatedService.slug,

        shortDescription:
          relatedService.shortDescription,

        category:
          relatedService.category,

        image:
          relatedService.image
            ? {
                url:
                  relatedService.image.url,

                alt:
                  relatedService.image.alt,
              }
            : undefined,
      })
    );

  /*
   * =========================================================
   * RELATED FAQS DATA
   * =========================================================
   */

  const relatedFaqs =
    faqDocuments.map((faq) => ({
      id: String(faq._id),

      question:
        faq.question,

      slug:
        faq.slug,

      answer:
        sanitizeBlogContent(faq.answer || "").html.replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim(),

      answerHtml:
        sanitizeBlogContent(faq.answer || "").html,
    }));

  /*
   * =========================================================
   * RELATED PROJECTS DATA
   * =========================================================
   */

  const relatedProjects =
    projectDocuments.map(
      (project) => ({
        id: String(project._id),

        title:
          project.title,

        slug:
          project.slug,

        shortDescription:
          project.shortDescription,

        industry:
          project.industry,
        classificationLabel: resolveProjectClassification(project).label,

        coverImage:
          project.coverImage
            ? {
                url:
                  project.coverImage.url,

                alt:
                  project.coverImage.alt,
              }
            : undefined,
      })
    );

  /*
   * =========================================================
   * SEO URL
   * =========================================================
   */

  const serviceUrl =
    `${SITE_URL}/services/${service.slug}`;

  const { title: serviceTitle, description: serviceDescription } = getServiceSeo(service);

  /*
   * =========================================================
   * SERVICE SCHEMA
   * =========================================================
   */

  const serviceSchema: Record<
    string,
    unknown
  > = {
    "@context":
      "https://schema.org",

    "@type":
      "Service",

    "@id":
      `${serviceUrl}#service`,

    name:
      service.title,

    description:
      serviceDescription,

    url:
      serviceUrl,

    provider: {
      "@type":
        "Organization",

      "@id":
        `${SITE_URL}/#organization`,

      name:
        "Aman Digital Solutions",

      url:
        SITE_URL,
    },

    areaServed: {
      "@type":
        "Place",

      name:
        "Worldwide",
    },

    ...(service.category
      ? {
          serviceType:
            service.category,
        }
      : {}),

    ...(service.image?.url
      ? {
          image:
            service.image.url,
        }
      : {}),

    ...(typeof service.startingPrice ===
    "number" && !/month|year|week/i.test(service.priceLabel || "")
      ? {
          offers: {
            "@type":
              "Offer",

            price:
              service.startingPrice,

            priceCurrency:
              "INR",

            url:
              serviceUrl,
          },
        }
      : {}),
  };


  /* =========================================================
   FAQ PAGE SCHEMA
========================================================= */

const faqSchema =
  relatedFaqs.length > 0
    ? {
        "@context": "https://schema.org",
        "@type": "FAQPage",

        "@id": `${serviceUrl}#faq`,

        mainEntity: relatedFaqs.map((faq) => ({
          "@type": "Question",

          name: faq.question,

          acceptedAnswer: {
            "@type": "Answer",
            text: faq.answer,
          },
        })),
      }
    : null;
  /*
   * =========================================================
   * WEBPAGE SCHEMA
   * =========================================================
   */

  const webPageSchema =
    getWebPageSchema({
      url:
        serviceUrl,

      name:
        serviceTitle,

      description:
        serviceDescription,

      image:
        service.ogImage?.url ||
        service.image?.url,
    });

  return (
    <>
      <Navbar />

      {/* BREADCRUMB STRUCTURED DATA */}

      <BreadcrumbSchema
        items={[
          {
            name: "Home",
            url: "/",
          },

          {
            name: "Services",
            url: "/services",
          },

          {
            name: service.title,
            url:
              `/services/${service.slug}`,
          },
        ]}
      />

      {/* SERVICE SCHEMA */}

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html:
            safeJsonLd(
              serviceSchema
            ),
        }}
      />

      {/* FAQ PAGE SCHEMA */}

{faqSchema && (
  <script
    type="application/ld+json"
    dangerouslySetInnerHTML={{
      __html: safeJsonLd(faqSchema),
    }}
  />
)}

      {/* WEBPAGE SCHEMA */}

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html:
            safeJsonLd(
              webPageSchema
            ),
        }}
      />

      {/* SEMANTIC BREADCRUMB */}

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
            <Link href="/services">
              Services
            </Link>
          </li>

          <li aria-current="page">
            {service.title}
          </li>
        </ol>
      </nav>

      {/* MAIN CONTENT */}

      <main id="main-content"  className="w-full max-w-full overflow-x-clip">
        <ServiceDetailPage
          service={service}
          relatedServices={
            relatedServices
          }
          relatedProjects={
            relatedProjects
          }
          relatedFaqs={
            relatedFaqs
          }
        />
      </main>

      <Footer />
    </>
  );
}