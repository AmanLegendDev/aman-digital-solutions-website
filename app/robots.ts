import type { MetadataRoute } from "next";

import { SITE_URL } from "@/lib/seo/site-url";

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