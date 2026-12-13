"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, Check, Sparkles, X } from "lucide-react";

import { trackEvent } from "@/lib/analytics/track";
import type { ActiveOffer } from "@/lib/offers/getActiveOffer";

type Props = { offer: ActiveOffer };

function formatPrice(price?: number) {
  if (typeof price !== "number") return null;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(price);
}

function readableContent(value?: string) {
  return (value ?? "")
    .replace(/<br\s*\/?\s*>/gi, "\n")
    .replace(/<\/(p|h[1-6]|li)>/gi, "\n")
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .trim();
}

export default function OfferAnnouncementBar({ offer }: Props) {
  const [open, setOpen] = useState(false);
  const [hasOpened, setHasOpened] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLElement>(null);
  const price = formatPrice(offer.offerPrice);
  const original = formatPrice(offer.originalPrice);

  useEffect(() => {
    trackEvent("offer_impression", {
      offer_slug: offer.slug,
      placement: "home_side_tab",
    });
  }, [offer.slug]);

  useEffect(() => {
    if (!open) return;

    const body = document.body;
    const scrollY = window.scrollY;
    const previousStyles = {
      position: body.style.position,
      top: body.style.top,
      width: body.style.width,
      overflow: body.style.overflow,
    };
    const previousFocus =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    body.style.position = "fixed";
    body.style.top = `-${scrollY}px`;
    body.style.width = "100%";
    body.style.overflow = "hidden";
    closeRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closePreview();
        return;
      }

      if (event.key !== "Tab" || !dialogRef.current) return;
      const focusable = Array.from(
        dialogRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
      ).filter((element) => element.offsetParent !== null);

      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      body.style.position = previousStyles.position;
      body.style.top = previousStyles.top;
      body.style.width = previousStyles.width;
      body.style.overflow = previousStyles.overflow;
      window.scrollTo(0, scrollY);
      previousFocus?.focus();
    };
    // closePreview is stable for this component instance and only updates local state.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  function openPreview() {
    trackEvent("offer_preview_open", {
      offer_slug: offer.slug,
      placement: "home_side_tab",
    });
    if (hasOpened) {
      trackEvent("offer_reopen", {
        offer_slug: offer.slug,
        placement: "home_side_tab",
      });
    }
    setHasOpened(true);
    setOpen(true);
  }

  function closePreview() {
    if (open) {
      trackEvent("offer_dismiss", {
        offer_slug: offer.slug,
        placement: "home_side_tab",
      });
    }
    setOpen(false);
  }

  return (
    <>
      <motion.aside
        initial={{ opacity: 0, x: 18 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ type: "spring", stiffness: 240, damping: 26 }}
        className="fixed right-0 top-[42%] z-40"
      >
        <button
          ref={triggerRef}
          type="button"
          onClick={openPreview}
          aria-label={`Open special offer: ${offer.title}`}
          aria-haspopup="dialog"
          aria-expanded={open}
          className="flex min-h-[116px] w-11 flex-col items-center justify-center gap-3 rounded-l-2xl border border-r-0 border-[#FFD400]/25 bg-[#101820] py-3 text-[#FFD65A] shadow-[0_16px_45px_rgba(0,0,0,0.38)] outline-none transition-colors hover:bg-[#18232D] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#FFD400] sm:min-h-[126px] sm:w-12"
        >
          <Sparkles size={17} strokeWidth={1.8} />
          <span className="rotate-180 text-[9px] font-bold uppercase tracking-[0.18em] [writing-mode:vertical-rl]">
            Special offer
          </span>
          <ArrowUpRight size={13} className="opacity-70" />
        </button>
      </motion.aside>

      <AnimatePresence>
        {open ? (
          <motion.div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-3 backdrop-blur-md sm:p-6"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) closePreview();
            }}
          >
            <motion.section
              ref={dialogRef}
              role="dialog"
              aria-modal="true"
              aria-labelledby="active-offer-title"
              initial={{ opacity: 0, y: 18, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.985 }}
              transition={{ type: "spring", stiffness: 260, damping: 26 }}
              className="relative max-h-[min(86dvh,740px)] w-full max-w-lg overflow-y-auto overscroll-contain rounded-[26px] border border-[#FFD400]/20 bg-[#0B1118] p-5 shadow-[0_35px_100px_rgba(0,0,0,0.65)] sm:p-8"
            >
              <button
                ref={closeRef}
                type="button"
                onClick={closePreview}
                aria-label="Close offer preview and return to side tab"
                className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full border border-white/10 text-white/55 transition hover:border-[#FFD400]/40 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFD400]"
              >
                <X size={17} />
              </button>

              <span className="inline-flex items-center gap-2 rounded-full border border-[#FFD400]/25 bg-[#FFD400]/[0.08] px-3 py-1.5 text-[9px] font-bold uppercase tracking-[0.18em] text-[#FFD65A]">
                <Sparkles size={12} />
                {offer.badge || "Special offer"}
              </span>

              <h2
                id="active-offer-title"
                className="mt-5 pr-8 text-2xl font-semibold leading-tight tracking-[-0.04em] text-white sm:text-3xl"
              >
                {offer.title}
              </h2>
              <p className="mt-3 text-sm leading-7 text-white/55">
                {offer.shortDescription}
              </p>

              {price ? (
                <div className="mt-5 flex flex-wrap items-baseline gap-3">
                  <strong className="text-3xl font-semibold text-[#FFD400]">{price}</strong>
                  {original ? <del className="text-sm text-white/35">{original}</del> : null}
                  {offer.discountLabel ? (
                    <span className="rounded-full bg-[#FFD400]/10 px-2.5 py-1 text-[10px] font-bold text-[#FFD65A]">
                      {offer.discountLabel}
                    </span>
                  ) : null}
                </div>
              ) : null}

              {offer.description ? (
                <div className="mt-6 whitespace-pre-line border-t border-white/[0.08] pt-5 text-sm leading-7 text-white/70">
                  {readableContent(offer.description)}
                </div>
              ) : null}

              {offer.highlights.length > 0 ? (
                <div className="mt-6">
                  <h3 className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/40">Offer highlights</h3>
                  <ul className="mt-3 space-y-2">
                    {offer.highlights.map((item, index) => (
                      <li key={index} className="flex gap-2 text-xs leading-5 text-white/65">
                        <Check size={14} className="mt-0.5 shrink-0 text-[#FFD400]" />
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {offer.includedFeatures.length > 0 ? (
                <div className="mt-6">
                  <h3 className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/40">What's included</h3>
                  <ul className="mt-3 space-y-2">
                    {offer.includedFeatures.map((item, index) => (
                      <li key={index} className="flex gap-2 text-xs leading-5 text-white/65">
                        <Check size={14} className="mt-0.5 shrink-0 text-[#FFD400]" />
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {offer.termsAndConditions ? (
                <div className="mt-6 border-t border-white/[0.08] pt-5">
                  <h3 className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/40">Terms &amp; conditions</h3>
                  <p className="mt-2 whitespace-pre-line text-[11px] leading-6 text-white/40">
                    {readableContent(offer.termsAndConditions)}
                  </p>
                </div>
              ) : null}

              <div className="mt-7 flex flex-col gap-2 sm:flex-row">
                <Link
                  href={`/offers/${encodeURIComponent(offer.slug)}`}
                  onClick={() => {
                    trackEvent("offer_accept", {
                      offer_slug: offer.slug,
                      placement: "home_side_tab",
                    });
                    setOpen(false);
                  }}
                  className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-[#FFD400] px-5 text-xs font-bold text-black transition hover:bg-[#FFE04D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  Explore full offer <ArrowUpRight size={14} />
                </Link>
                <button
                  type="button"
                  onClick={closePreview}
                  className="h-11 rounded-full border border-white/10 px-5 text-xs font-semibold text-white/65 transition hover:border-white/25 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFD400]"
                >
                  Close preview
                </button>
              </div>
            </motion.section>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </>
  );
}
