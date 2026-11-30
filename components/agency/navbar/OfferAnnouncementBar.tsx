
"use client";

import Link from "next/link";
import { ArrowUpRight, Sparkles, X } from "lucide-react";

import type { ActiveOffer } from "@/lib/offers/getActiveOffer";

type OfferAnnouncementBarProps = {
  offer: ActiveOffer;
  onDismiss: () => void;
};

function formatPrice(price?: number) {
  if (typeof price !== "number") return null;

  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(price);
}

export default function OfferAnnouncementBar({
  offer,
  onDismiss,
}: OfferAnnouncementBarProps) {
  if (!offer) return null;

  const offerPrice = formatPrice(offer.offerPrice);
  const originalPrice = formatPrice(offer.originalPrice);

 
return (
  <div
    role="region"
    aria-label="Current special offer"
    className="
      fixed inset-x-0 top-0 z-[55]
      border-b border-[#FFC400]/15
      bg-[#090909]/95
      shadow-[0_8px_30px_rgba(0,0,0,0.35)]
      backdrop-blur-2xl
    "
  >
    <div
      className="
        relative mx-auto flex min-h-12 max-w-7xl
        items-center justify-center gap-2
        px-3 py-2 sm:px-6
      "
    >
      <div
        aria-hidden="true"
        className="
          pointer-events-none absolute inset-0
          bg-[radial-gradient(ellipse_at_center,rgba(255,196,0,0.07),transparent_65%)]
        "
      />

      <Link
        href={`/offers/${encodeURIComponent(offer.slug)}`}
        className="
          group relative flex min-w-0 flex-1
          flex-col items-center justify-center gap-1.5
          outline-none focus-visible:ring-2
          focus-visible:ring-inset focus-visible:ring-[#FFC400]
          sm:flex-row sm:gap-3
        "
      >
        {/* FIRST ROW */}
        <div className="flex min-w-0 items-center justify-center gap-2">
          <span
            className="
              inline-flex shrink-0 items-center gap-1.5
              rounded-full border border-[#FFC400]/25
              bg-[#FFC400]/[0.08] px-2.5 py-1
              text-[9px] font-bold uppercase
              tracking-[0.12em] text-[#FFC400]
            "
          >
            <Sparkles size={11} />
            {offer.badge || "SPECIAL OFFER"}
          </span>

          <span className="max-w-[180px] truncate text-[11px] font-semibold text-white sm:hidden">
            {offer.title}
          </span>
        </div>

        {/* DESKTOP TEXT */}
        <span className="hidden min-w-0 items-center gap-2 sm:inline-flex">
          <span className="truncate text-xs font-semibold text-white">
            {offer.title}
          </span>

          <span className="h-1 w-1 shrink-0 rounded-full bg-[#555]" />

          <span className="max-w-[260px] truncate text-xs text-neutral-400">
            {offer.shortDescription}
          </span>
        </span>

        {/* SECOND ROW / DESKTOP INLINE */}
        <span className="inline-flex shrink-0 items-center justify-center gap-2">
          {offerPrice && (
            <span className="inline-flex items-center gap-1.5">
              <span className="text-xs font-bold text-[#FFC400]">
                {offerPrice}
              </span>

              {originalPrice && (
                <span className="text-[10px] text-neutral-500 line-through">
                  {originalPrice}
                </span>
              )}

              {offer.discountLabel && (
                <span className="hidden rounded-md bg-[#FFC400]/10 px-1.5 py-0.5 text-[9px] font-bold text-[#FFC400] md:inline-flex">
                  {offer.discountLabel}
                </span>
              )}
            </span>
          )}

          <span
            className="
              inline-flex shrink-0 items-center gap-1
              text-[10px] font-bold text-[#FFC400]
              transition-transform duration-200
              group-hover:translate-x-0.5 sm:text-[11px]
            "
          >
            Explore <ArrowUpRight size={13} />
          </span>
        </span>
      </Link>

      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss offer announcement"
        className="
          relative ml-1 flex h-7 w-7 shrink-0
          items-center justify-center rounded-full
          text-neutral-500 transition-colors
          hover:bg-white/[0.07] hover:text-white
          focus-visible:outline-none
          focus-visible:ring-2 focus-visible:ring-[#FFC400]
        "
      >
        <X size={14} />
      </button>
    </div>
  </div>
);

}
