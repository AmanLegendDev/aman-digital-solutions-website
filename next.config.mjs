
/** @type {import('next').NextConfig} */

// Report-Only: the browser logs violations in the console but blocks
// nothing. After a week of clean console on the live site, rename the
// header key to "Content-Security-Policy" to enforce it.
const cspReportOnly = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://www.googletagmanager.com https://www.google-analytics.com https://connect.facebook.net",
  "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
  "img-src 'self' data: blob: https://res.cloudinary.com https://www.google-analytics.com https://www.facebook.com https://*.googleusercontent.com",
  "font-src 'self' data: https://fonts.gstatic.com",
  "connect-src 'self' https://www.google-analytics.com https://*.google-analytics.com https://www.googletagmanager.com https://res.cloudinary.com https://api.cloudinary.com",
  "frame-src 'self' https://www.youtube.com https://www.youtube-nocookie.com https://player.vimeo.com https://www.google.com",
  "media-src 'self' https://res.cloudinary.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
].join("; ");

const nextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
      },
    ],
    formats: ["image/avif", "image/webp"],
    // Optimised images are cached for 31 days instead of 60 seconds,
    // so they are not re-processed on every cold visit.
    minimumCacheTTL: 2678400,
  },

  // Ship only the icons / animation helpers that are actually used.
  experimental: {
    optimizePackageImports: [
      "lucide-react",
      "react-icons",
      "framer-motion",
    ],
  },

  poweredByHeader: false,

  async redirects() {
    return [
      // Always use the preferred https://www host (SEO: one canonical host).
      {
        source: "/:path*",
        has: [
          {
            type: "host",
            value: "amandigitalsolutions.com",
          },
        ],
        destination:
          "https://www.amandigitalsolutions.com/:path*",
        permanent: true,
      },

      // Old booking URL
      {
        source: "/booking",
        destination: "/start-a-project",
        permanent: true,
      },

      // Old FAQ detail URL
      {
        source:
          "/faq/how-do-you-make-a-website-easier-for-customers-to-use",
        destination: "/faq",
        permanent: true,
      },
    ];
  },

  async headers() {
    return [
      // Public static files are not fingerprinted, so cache them for a
      // day and let browsers / the CDN revalidate in the background.
      {
        source:
          "/:file(.*\\.(?:png|jpg|jpeg|webp|avif|svg|ico))",
        headers: [
          {
            key: "Cache-Control",
            value:
              "public, max-age=86400, stale-while-revalidate=604800",
          },
        ],
      },
      {
        source: "/(.*)",
        headers: [
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          {
            key: "X-Frame-Options",
            value: "SAMEORIGIN",
          },
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains",
          },
          {
            key: "Content-Security-Policy-Report-Only",
            value: cspReportOnly,
          },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
