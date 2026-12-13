import { sanitizeBlogContent } from "@/lib/security/sanitize-blog-html";
import GalleryDetailHeroSection from "./GalleryDetailHeroSection";
import GalleryMediaSection from "./GalleryMediaSection";
import GalleryRelatedProjectSection from "./GalleryRelatedProjectSection";
import GalleryFinalCtaSection from "./GalleryFinalCtaSection";

/* =========================================================
   TYPES
========================================================= */

export type GalleryDetailMedia = {
  _id: string;

  type: "image" | "video";

  url: string;
  publicId?: string;

  thumbnailUrl?: string;
  thumbnailPublicId?: string;

  alt?: string;
  caption?: string;

  displayOrder: number;
};

export type GalleryDetailProject = {
  _id: string;
  title: string;
  slug: string;
};

export type GalleryDetailData = {
  _id: string;

  title: string;
  slug: string;

  shortDescription?: string;
  description?: string;

  coverImage?: {
    url: string;
    publicId?: string;
    alt?: string;
  };

  media: GalleryDetailMedia[];

  project?: GalleryDetailProject;

  category?: string;

  featured: boolean;
  displayOrder: number;
};

/* =========================================================
   PROPS
========================================================= */

type GalleryDetailPageProps = {
  gallery: GalleryDetailData;
};

/* =========================================================
   PAGE
========================================================= */

export default function GalleryDetailPage({
  gallery,
}: GalleryDetailPageProps) {
  const safeDescription = sanitizeBlogContent(gallery.description || "").html;

  return (
    <main className="min-h-screen bg-[#050505] text-white">
      {/* =====================================================
          HERO
      ===================================================== */}

      <GalleryDetailHeroSection
        gallery={gallery}
      />

      {gallery.description?.trim() && (
        <section className="border-y border-white/[0.06] bg-[#080808] py-16 sm:py-20">
          <div className="mx-auto max-w-5xl px-5 sm:px-8">
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#FFC400]">About this gallery</p>
            <h2 className="mt-3 text-2xl font-semibold tracking-tight text-white sm:text-3xl">{gallery.title}</h2>
            <div
              className="mt-6 text-sm leading-8 text-neutral-400 sm:text-base [&_p]:mb-5 [&_p:last-child]:mb-0 [&_h2]:mb-3 [&_h2]:mt-8 [&_h2]:text-2xl [&_h2]:font-semibold [&_h2]:text-white [&_h3]:mb-2 [&_h3]:mt-6 [&_h3]:text-lg [&_h3]:font-semibold [&_h3]:text-white [&_ul]:my-5 [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-6 [&_ol]:my-5 [&_ol]:list-decimal [&_ol]:space-y-2 [&_ol]:pl-6 [&_a]:text-[#FFC400] [&_strong]:text-white"
              dangerouslySetInnerHTML={{ __html: safeDescription }}
            />
          </div>
        </section>
      )}

      {/* =====================================================
          MEDIA
      ===================================================== */}

      <GalleryMediaSection
        media={gallery.media}
        title={gallery.title}
      />

      {/* =====================================================
          RELATED PROJECT
      ===================================================== */}

      {gallery.project && (
        <GalleryRelatedProjectSection
          project={gallery.project}
        />
      )}

      {/* =====================================================
          FINAL CTA
      ===================================================== */}

      <GalleryFinalCtaSection
        title={gallery.title}
      />
    </main>
  );
}