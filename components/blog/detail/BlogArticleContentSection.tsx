"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, BookOpen, X } from "lucide-react";

import { sanitizeBlogContent } from "@/lib/security/sanitize-blog-html";

type BlogArticleContentSectionProps = {
  content: string;
};

type ActiveImage = {
  src: string;
  alt: string;
};

export default function BlogArticleContentSection({
  content,
}: BlogArticleContentSectionProps) {
  const articleRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const [activeImage, setActiveImage] = useState<ActiveImage | null>(null);

  const { html: safeContent, jsonLd } = sanitizeBlogContent(content || "", { article: true });

  useEffect(() => {
    const article = articleRef.current;
    if (!article) return;

    const handleArticleClick = (event: MouseEvent) => {
      const target = event.target;
      if (!(target instanceof HTMLImageElement)) return;

      const image = target;
      if (!image.currentSrc && !image.src) return;

      event.preventDefault();
      setActiveImage({
        src: image.currentSrc || image.src,
        alt: image.alt || "Expanded article image",
      });
    };

    article.addEventListener("click", handleArticleClick);
    return () => article.removeEventListener("click", handleArticleClick);
  }, []);

  useEffect(() => {
    if (!activeImage) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setActiveImage(null);
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [activeImage]);

  if (!content?.trim()) return null;

  return (
    <section
      aria-label="Article content"
      className="relative bg-[#050505] py-16 sm:py-20 lg:py-24"
    >
      <div className="mx-auto max-w-6xl px-5 sm:px-8 lg:px-10">
        <div className="grid gap-12 lg:grid-cols-[220px_minmax(0,760px)] lg:gap-16">
          <aside aria-label="Article navigation" className="hidden lg:block">
            <div className="sticky top-28">
              <div className="border-l border-white/[0.08] pl-5">
                <div className="flex items-center gap-2">
                  <BookOpen size={13} aria-hidden="true" className="text-[#FFC400]" />
                  <span className="text-[9px] font-semibold uppercase tracking-[0.17em] text-[#FFC400]">
                    Article
                  </span>
                </div>
                <p className="mt-4 text-[10px] leading-5 text-neutral-700">
                  Take your time. Good ideas are worth understanding properly.
                </p>
                <div aria-hidden="true" className="mt-7 h-px w-12 bg-[#FFC400]/30" />
                <a
                  href="#article-content"
                  className="mt-6 inline-flex items-center gap-2 rounded-sm text-[9px] font-semibold uppercase tracking-[0.14em] text-neutral-600 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC400]"
                >
                  Start reading
                  <ArrowUpRight size={11} aria-hidden="true" />
                </a>
              </div>
            </div>
          </aside>

          <article id="article-content" className="min-w-0">
            <div className="mb-8 flex items-center gap-2 lg:hidden">
              <span aria-hidden="true" className="h-px w-7 bg-[#FFC400]/40" />
              <span className="text-[9px] font-semibold uppercase tracking-[0.17em] text-[#FFC400]">
                Article
              </span>
            </div>

            <div
              ref={articleRef}
              className="blog-article-content [&_img]:cursor-zoom-in [&_img]:transition-opacity [&_img:hover]:opacity-90"
              dangerouslySetInnerHTML={{ __html: safeContent }}
            />

            {jsonLd.map((json, index) => (
              <script
                key={index}
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: json }}
              />
            ))}
          </article>
        </div>
      </div>

      {activeImage && (
        <div
          className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/95 p-4 backdrop-blur-md sm:p-8"
          role="dialog"
          aria-modal="true"
          aria-label="Expanded article image"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setActiveImage(null);
          }}
        >
          <button
            ref={closeButtonRef}
            type="button"
            onClick={() => setActiveImage(null)}
            aria-label="Close image viewer"
            className="absolute right-4 top-4 z-10 flex h-11 w-11 items-center justify-center rounded-full border border-white/15 bg-[#171717] text-white transition hover:border-[#FFC400]/50 hover:text-[#FFC400] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC400] sm:right-7 sm:top-7"
          >
            <X size={20} />
          </button>

          <img
            src={activeImage.src}
            alt={activeImage.alt}
            className="max-h-[88dvh] max-w-full rounded-lg object-contain"
          />
        </div>
      )}
    </section>
  );
}
