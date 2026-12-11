import type { MetadataRoute } from "next";

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://www.amandigitalsolutions.com").replace(/\/+$/, "");

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/admin/",
        "/api/",
        "/login",
        "/maintenance",
        "/google-reviews-test",
      ],
    },

    sitemap:
      `${SITE_URL}/sitemap.xml`,
  };
}