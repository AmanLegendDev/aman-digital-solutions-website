
import type { MetadataRoute } from "next";

import { connectDB } from "@/lib/db/connect";

import Service from "@/models/Service";
import Project from "@/models/Project";
import Gallery from "@/models/Gallery";
import Blog from "@/models/Blog";
import Offer from "@/models/Offer";
import Location from "@/models/Location";

// Always use the preferred HTTPS + www domain.
const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ||
  "https://www.amandigitalsolutions.com"
).replace(/\/+$/, "");

// This URL is reported as a non-existent blog page in GSC.
// Do not include it in the sitemap.
const EXCLUDED_BLOG_SLUGS = new Set([
  "how-much-does-a-business-website-cost-in-shimla-in-2026-a-practical-guide",
]);

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connectDB();

  const [services, projects, galleries, blogs, offers, locations] =
    await Promise.all([
      Service.find({ published: true })
        .select("slug updatedAt")
        .lean(),

      Project.find({ published: true })
        .select("slug updatedAt")
        .lean(),

      Gallery.find({ published: true })
        .select("slug updatedAt")
        .lean(),

      Blog.find({ published: true })
        .select("slug updatedAt")
        .lean(),

      Offer.find({ published: true })
        .select("slug updatedAt")
        .lean(),

      Location.find({ published: true })
        .select("slug updatedAt")
        .lean(),
    ]);

  // STATIC PAGES
  const staticPages: MetadataRoute.Sitemap = [
    {
      url: SITE_URL,
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${SITE_URL}/services`,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${SITE_URL}/projects`,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${SITE_URL}/offers`,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${SITE_URL}/reviews`,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${SITE_URL}/pricing`,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${SITE_URL}/start-a-project`,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${SITE_URL}/contact`,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${SITE_URL}/blog`,
      changeFrequency: "weekly",
      priority: 0.8,
    },
    {
      url: `${SITE_URL}/gallery`,
      changeFrequency: "weekly",
      priority: 0.7,
    },
    {
      url: `${SITE_URL}/locations`,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${SITE_URL}/faq`,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${SITE_URL}/about`,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${SITE_URL}/privacy`,
      changeFrequency: "yearly",
      priority: 0.3,
    },
    {
      url: `${SITE_URL}/terms`,
      changeFrequency: "yearly",
      priority: 0.3,
    },
  ];

  // SERVICE PAGES
  const servicePages: MetadataRoute.Sitemap = services
    .filter((service) => service.slug?.trim())
    .map((service) => ({
      url: `${SITE_URL}/services/${service.slug}`,
      ...(service.updatedAt
        ? { lastModified: new Date(service.updatedAt) }
        : {}),
      changeFrequency: "monthly",
      priority: 0.8,
    }));

  // PROJECT PAGES
  const projectPages: MetadataRoute.Sitemap = projects
    .filter((project) => project.slug?.trim())
    .map((project) => ({
      url: `${SITE_URL}/projects/${project.slug}`,
      ...(project.updatedAt
        ? { lastModified: new Date(project.updatedAt) }
        : {}),
      changeFrequency: "monthly",
      priority: 0.8,
    }));

  // GALLERY PAGES
  const galleryPages: MetadataRoute.Sitemap = galleries
    .filter((gallery) => gallery.slug?.trim())
    .map((gallery) => ({
      url: `${SITE_URL}/gallery/${gallery.slug}`,
      ...(gallery.updatedAt
        ? { lastModified: new Date(gallery.updatedAt) }
        : {}),
      changeFrequency: "monthly",
      priority: 0.6,
    }));

  // BLOG PAGES
  const blogPages: MetadataRoute.Sitemap = blogs
    .filter(
      (blog) =>
        blog.slug?.trim() &&
        !EXCLUDED_BLOG_SLUGS.has(blog.slug)
    )
    .map((blog) => ({
      url: `${SITE_URL}/blog/${blog.slug}`,
      ...(blog.updatedAt
        ? { lastModified: new Date(blog.updatedAt) }
        : {}),
      changeFrequency: "monthly",
      priority: 0.7,
    }));

  // PUBLISHED OFFER PAGES
  const offerPages: MetadataRoute.Sitemap = offers
    .filter((offer) => offer.slug?.trim())
    .map((offer) => ({
      url: `${SITE_URL}/offers/${offer.slug}`,
      ...(offer.updatedAt
        ? { lastModified: new Date(offer.updatedAt) }
        : {}),
      changeFrequency: "weekly",
      priority: 0.8,
    }));

  // LOCATION PAGES (e.g. /locations/shimla)
  const locationPages: MetadataRoute.Sitemap = locations
    .filter((location) => location.slug?.trim())
    .map((location) => ({
      url: `${SITE_URL}/locations/${location.slug}`,
      ...(location.updatedAt
        ? { lastModified: new Date(location.updatedAt) }
        : {}),
      changeFrequency: "monthly",
      priority: 0.7,
    }));

  // COMBINE ALL PAGES
  const allPages: MetadataRoute.Sitemap = [
    ...staticPages,
    ...servicePages,
    ...projectPages,
    ...galleryPages,
    ...blogPages,
    ...offerPages,
    ...locationPages,
  ];

  // REMOVE DUPLICATE URLS
  const uniquePages = new Map<
    string,
    MetadataRoute.Sitemap[number]
  >();

  for (const page of allPages) {
    uniquePages.set(page.url, page);
  }

  return Array.from(uniquePages.values());
}
