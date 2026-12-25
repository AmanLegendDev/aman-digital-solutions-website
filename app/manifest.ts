import type { MetadataRoute } from "next";

import { SITE_URL } from "@/lib/seo/site-url";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Aman Digital Solutions",
    short_name: "Aman Digital",
    description:
      "Aman Digital Solutions is a Shimla-based web development and digital solutions company serving businesses across Himachal Pradesh, India and beyond.",
    start_url: "/",
    display: "standalone",
    background_color: "#050505",
    theme_color: "#050505",
    orientation: "portrait-primary",

    icons: [
      {
        src: `${SITE_URL}/icon.png`,
        sizes: "192x192",
        type: "image/png",
      },
    ],
  };
}