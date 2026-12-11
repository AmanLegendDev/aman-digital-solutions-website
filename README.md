# Aman Digital Solutions

**Aman Digital Solutions** is a founder-led web development and digital solutions studio based in Shimla, Himachal Pradesh. The studio builds business websites, e-commerce experiences and custom web applications for clients in Himachal Pradesh, across India and through remote projects.

Website: https://www.amandigitalsolutions.com

## What this project contains

This repository powers the public Aman Digital Solutions website and its private administration area.

- Public pages for services, projects, pricing, locations, articles, FAQs, reviews, gallery and contact enquiries
- CMS-managed content for services, projects, pricing plans, locations, blog posts, gallery items, FAQs and testimonials
- Admin tools for managing published website content
- Project enquiry and contact workflows
- Cloudinary-backed image management
- Search metadata, canonical URLs, Open Graph metadata, JSON-LD and dynamic sitemap generation
- Responsive layouts, accessible navigation and reduced-motion support
- Optional analytics and advertising tags that load only after a visitor accepts optional cookies

CMS content is read from MongoDB at runtime or during page revalidation. Updating this codebase does not automatically edit the live CMS records.

## Technology

| Area | Technology |
| --- | --- |
| Framework | Next.js 15 App Router |
| UI | React 19, TypeScript, Tailwind CSS |
| Motion and icons | Framer Motion, Lucide React |
| Data | MongoDB Atlas, Mongoose |
| Authentication | NextAuth |
| Validation and forms | Zod, React Hook Form |
| Media | Cloudinary |
| Email | Resend |
| Charts | Recharts |

The repository currently targets Node.js 22.x. Check the lockfile and package manifest before changing dependency versions.

## Project structure

```text
app/           Public routes, admin routes, API handlers and metadata routes
components/    Public UI, admin UI and reusable components
actions/       Server actions
lib/           Database, email, security, SEO, analytics and shared utilities
models/        Mongoose models
schemas/       Zod validation schemas
scripts/       Local maintenance and setup scripts
public/        Static images, icons and other public assets
types/         Shared TypeScript declarations
```

## Local development

Install dependencies and start the development server:

```bash
npm install
npm run dev
```

Useful checks:

```bash
npm run typecheck
npm run lint
npm run build
```

The application uses external services and environment configuration, including MongoDB, authentication, Cloudinary and email delivery. Provide the required environment variables in your local environment before running database-backed pages or workflows. Never commit secrets or production credentials.

## SEO and content notes

- Public CMS records are the source of truth for services, projects, pricing, locations, blogs, offers, gallery entries, FAQs and testimonials.
- Keep page metadata and structured data consistent with content that is actually visible to visitors.
- Preserve established public URLs unless a redirect plan has been reviewed.
- Verify sitemap entries against published records and reachable pages.
- Avoid adding unverified project counts, ratings, client outcomes or service claims.

## Privacy and tracking

The site stores a visitor's optional-cookie choice in local storage. Google Analytics, Google Tag Manager and Meta Pixel are not initialised until optional cookies are accepted. Visitors can reject optional tracking and reopen the choice from the Privacy Policy page.

If Google Tag Manager is configured, custom tags inside that container should also be configured with the appropriate consent requirements. A container can include third-party tags whose consent behavior is controlled inside Tag Manager.

## Contribution workflow

Use a focused feature branch for changes, review the resulting diff, and run the available checks before merging. Do not change production CMS records or environment secrets as part of a source-code-only update.
