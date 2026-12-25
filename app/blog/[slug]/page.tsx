import { safeJsonLd } from "@/lib/seo/site-url";
import { cache } from "react";

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { connectDB } from "@/lib/db/connect";
import Blog from "@/models/Blog";

import BlogDetailPage, {
  type BlogDetailData,
} from "@/components/blog/detail/BlogDetailPage";

import Navbar from "@/components/agency/navbar/Navbar";
import Footer from "@/components/agency/footer/Footer";

import BreadcrumbSchema from "@/components/seo/BreadcrumbSchema";
import { getWebPageSchema } from "@/lib/seo/schema";

/* =========================================================
   SITE CONFIG
========================================================= */

import { SITE_URL } from "@/lib/seo/site-url";

const SITE_NAME = "Aman Digital Solutions";

export const revalidate = 3600;

/* =========================================================
   PARAMS
========================================================= */

type BlogPageProps = {
  params: Promise<{
    slug: string;
  }>;
};

/* =========================================================
   FETCH BLOG
========================================================= */

const getBlogBySlug = cache(async (slug: string) => {
  await connectDB();

  return Blog.findOne({
    slug: slug.toLowerCase(),
    published: true,
  }).lean();
});

/* =========================================================
   FAQ EXTRACTION FROM BLOG HTML
========================================================= */

type ExtractedFAQ = {
  question: string;
  answer: string;
};

function htmlToPlainText(html: string): string {
  return html
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ")
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, " ")
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<\/(p|div|li|ul|ol|blockquote|pre)>/gi, " ")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;|&#160;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&#(\d+);/g, (_, code) => {
      const value = Number(code);

      return Number.isFinite(value) && value <= 0x10ffff
        ? String.fromCodePoint(value)
        : "";
    })
    .replace(/&#x([0-9a-f]+);/gi, (_, code) => {
      const value = parseInt(code, 16);

      return Number.isFinite(value) && value <= 0x10ffff
        ? String.fromCodePoint(value)
        : "";
    })
    .replace(/\s+/g, " ")
    .trim();
}

function extractBlogFAQs(content: string): ExtractedFAQ[] {
  if (!content?.trim()) return [];

  const headingRegex =
    /<(h[1-6])\b[^>]*>([\s\S]*?)<\/\1\s*>/gi;

  const headings: {
    level: number;
    text: string;
    start: number;
    end: number;
  }[] = [];

  let match: RegExpExecArray | null;

  while ((match = headingRegex.exec(content)) !== null) {
    headings.push({
      level: Number(match[1].substring(1)),
      text: htmlToPlainText(match[2]),
      start: match.index,
      end: headingRegex.lastIndex,
    });
  }

  /* Find FAQ section heading */

  const faqHeadingIndex = headings.findIndex((heading) =>
    /^(frequently\s+asked\s+questions?(?:\s*\(faqs?\))?|faqs?)\s*:?\s*$/i.test(
      heading.text
    )
  );

  if (faqHeadingIndex === -1) return [];

  const faqHeading = headings[faqHeadingIndex];

  const questionLevel = faqHeading.level + 1;

  /* Stop at the next heading of the same or higher level */

  const followingHeadings = headings.slice(faqHeadingIndex + 1);

  const sectionEndIndex = followingHeadings.findIndex(
    (heading) => heading.level <= faqHeading.level
  );

  const sectionHeadings =
    sectionEndIndex === -1
      ? followingHeadings
      : followingHeadings.slice(0, sectionEndIndex);

  /* Extract questions */

  const questions = sectionHeadings.filter(
    (heading) => heading.level === questionLevel
  );

  const uniqueFAQs: ExtractedFAQ[] = [];

  const seenQuestions = new Set<string>();

  for (const questionHeading of questions) {
    const question = questionHeading.text.trim();

    if (!question) continue;

    const normalizedQuestion = question.toLowerCase();

    if (seenQuestions.has(normalizedQuestion)) continue;

    const questionIndex = headings.indexOf(questionHeading);

    const nextHeading = headings
      .slice(questionIndex + 1)
      .find((heading) => heading.level <= questionLevel);

    const answerHtml = content.slice(
      questionHeading.end,
      nextHeading?.start ?? content.length
    );

    const answer = htmlToPlainText(answerHtml);

    if (!answer) continue;

    seenQuestions.add(normalizedQuestion);

    uniqueFAQs.push({
      question,
      answer,
    });
  }

  return uniqueFAQs;
}

/* =========================================================
   METADATA
========================================================= */

export async function generateMetadata({
  params,
}: BlogPageProps): Promise<Metadata> {
  const { slug } = await params;

  const blog = await getBlogBySlug(slug);

  /* NOT FOUND */

  if (!blog) {
    return {
      title: "Article Not Found | Aman Digital Solutions",

      description: "The requested article could not be found.",

      robots: {
        index: false,
        follow: false,
      },
    };
  }

  /* SEO VALUES */

  const title = blog.seoTitle?.trim() || blog.title;

  const description =
    blog.seoDescription?.trim() || blog.excerpt;

  const canonical = `${SITE_URL}/blog/${blog.slug}`;

  /* OPEN GRAPH */

  const ogTitle = blog.ogTitle?.trim() || title;

  const ogDescription =
    blog.ogDescription?.trim() || description;

  const ogImage =
    blog.ogImage?.url || blog.coverImage?.url;

  const ogImageAlt =
    blog.ogImage?.alt ||
    blog.coverImage?.alt ||
    blog.title;

  /* FINAL METADATA */

  return {
    title,

    description,

    alternates: {
      canonical,
    },

    openGraph: {
      type: "article",
      locale: "en_IN",
      siteName: SITE_NAME,
      url: canonical,
      title: ogTitle,
      description: ogDescription,

      ...(blog.publishedAt
        ? {
            publishedTime: blog.publishedAt.toISOString(),
          }
        : {}),

      ...(blog.updatedAt
        ? {
            modifiedTime: blog.updatedAt.toISOString(),
          }
        : {}),

      ...(blog.author
        ? {
            authors: [blog.author],
          }
        : {}),

      ...(blog.category
        ? {
            section: blog.category,
          }
        : {}),

      ...(Array.isArray(blog.tags) && blog.tags.length
        ? {
            tags: blog.tags,
          }
        : {}),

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

/* =========================================================
   PAGE
========================================================= */

export default async function BlogPage({
  params,
}: BlogPageProps) {
  const { slug } = await params;

  const blog = await getBlogBySlug(slug);

  /* NOT FOUND */

  if (!blog) {
    notFound();
  }

  /* =======================================================
     URL
  ======================================================== */

  const blogUrl = `${SITE_URL}/blog/${blog.slug}`;

  /* =======================================================
     SEO VALUES
  ======================================================== */

  const seoTitle = blog.seoTitle?.trim() || blog.title;

  const seoDescription =
    blog.seoDescription?.trim() || blog.excerpt;

  /* =======================================================
     PRIMARY IMAGE
  ======================================================== */

  const primaryImage =
    blog.ogImage?.url || blog.coverImage?.url;

  const primaryImageAlt =
    blog.ogImage?.alt ||
    blog.coverImage?.alt ||
    blog.title;

  /* =======================================================
     BLOG ARTICLE SCHEMA
  ======================================================== */

  const articleSchema = {
    "@type": "BlogPosting",

    "@id": `${blogUrl}#article`,

    headline: blog.title,

    description: seoDescription,

    url: blogUrl,

    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": `${blogUrl}#webpage`,
    },

    ...(blog.author
      ? {
          author: {
            "@type": "Organization",

            name: blog.author,

            ...(blog.author === SITE_NAME
              ? {
                  url: SITE_URL,
                }
              : {}),
          },
        }
      : {}),

    publisher: {
      "@type": "Organization",

      "@id": `${SITE_URL}/#organization`,

      name: SITE_NAME,

      url: SITE_URL,

      logo: {
        "@type": "ImageObject",
        url: `${SITE_URL}/icon.png`,
      },
    },

    ...(blog.publishedAt
      ? {
          datePublished: blog.publishedAt.toISOString(),
        }
      : {}),

    ...(blog.updatedAt
      ? {
          dateModified: blog.updatedAt.toISOString(),
        }
      : blog.publishedAt
        ? {
            dateModified: blog.publishedAt.toISOString(),
          }
        : {}),

    ...(primaryImage
      ? {
          image: {
            "@type": "ImageObject",
            url: primaryImage,
            caption: primaryImageAlt,
          },
        }
      : {}),

    ...(blog.category
      ? {
          articleSection: blog.category,
        }
      : {}),

    ...(Array.isArray(blog.tags) && blog.tags.length
      ? {
          keywords: blog.tags.join(", "),
        }
      : {}),
  };

  /* =======================================================
     WEBPAGE SCHEMA
  ======================================================== */

  const webPageSchema = getWebPageSchema({
    url: blogUrl,
    name: seoTitle,
    description: seoDescription,
  });

  /* =======================================================
     FAQ PAGE SCHEMA
  ======================================================== */

  const faqItems: ExtractedFAQ[] = extractBlogFAQs(
    typeof blog.content === "string"
      ? blog.content
      : ""
  );

  const faqSchema =
    faqItems.length > 0
      ? {
          "@context": "https://schema.org",
          "@type": "FAQPage",
          "@id": `${blogUrl}#faq`,

          mainEntity: faqItems.map(
            (faq: ExtractedFAQ) => ({
              "@type": "Question",

              name: faq.question,

              acceptedAnswer: {
                "@type": "Answer",
                text: faq.answer,
              },
            })
          ),
        }
      : null;

  /* =======================================================
     BLOG DETAIL DATA
  ======================================================== */

  const blogDetailData = {
    title: blog.title,

    slug: blog.slug,

    excerpt: blog.excerpt,

    content: blog.content,

    coverImage: blog.coverImage
      ? {
          url: blog.coverImage.url,

          publicId:
            blog.coverImage.publicId || undefined,

          alt:
            blog.coverImage.alt || blog.title,
        }
      : undefined,

    author: blog.author,

    category: blog.category,

    tags: Array.isArray(blog.tags)
      ? blog.tags
      : [],

    readingTime:
      blog.readingTime !== undefined
        ? blog.readingTime
        : undefined,

    publishedAt: blog.publishedAt
      ? blog.publishedAt.toISOString()
      : undefined,
  } satisfies BlogDetailData;

  /* =======================================================
     RENDER
  ======================================================== */

  return (
    <>
      <Navbar />

      {/* ===================================================
          BREADCRUMB SCHEMA
      =================================================== */}

      <BreadcrumbSchema
        items={[
          {
            name: "Home",
            url: "/",
          },

          {
            name: "Blog",
            url: "/blog",
          },

          {
            name: blog.title,
            url: `/blog/${blog.slug}`,
          },
        ]}
      />

      {/* ===================================================
          BLOG ARTICLE SCHEMA
      =================================================== */}

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: safeJsonLd({
            "@context": "https://schema.org",
            ...articleSchema,
          }).replace(/</g, "\\u003c"),
        }}
      />

      {/* ===================================================
          WEBPAGE SCHEMA
      =================================================== */}

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: safeJsonLd(webPageSchema).replace(
            /</g,
            "\\u003c"
          ),
        }}
      />

      {/* ===================================================
          FAQ PAGE SCHEMA
      =================================================== */}

      {faqSchema && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: safeJsonLd(faqSchema).replace(
              /</g,
              "\\u003c"
            ),
          }}
        />
      )}

      {/* ===================================================
          SEMANTIC BREADCRUMB
      =================================================== */}

      <nav
        aria-label="Breadcrumb"
        className="sr-only"
      >
        <ol>
          <li>
            <Link href="/">Home</Link>
          </li>

          <li>
            <Link href="/blog">Blog</Link>
          </li>

          <li aria-current="page">
            {blog.title}
          </li>
        </ol>
      </nav>

      {/* ===================================================
          BLOG ARTICLE
      =================================================== */}

      <main id="main-content">
        <BlogDetailPage blog={blogDetailData} />
      </main>

      <Footer />
    </>
  );
}
