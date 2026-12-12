"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowUpRight,
  Check,
  ChevronLeft,
  Sparkles,
  X,
} from "lucide-react";
import type { ActiveOffer } from "@/lib/offers/getActiveOffer";

type Props = { offer: ActiveOffer; onDismiss: () => void };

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

export default function OfferAnnouncementBar({ offer, onDismiss }: Props) {
  const [open, setOpen] = useState(false);
  const [focused, setFocused] = useState(false);
  const price = formatPrice(offer.offerPrice);
  const original = formatPrice(offer.originalPrice);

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

    body.style.position = "fixed";
    body.style.top = `-${scrollY}px`;
    body.style.width = "100%";
    body.style.overflow = "hidden";

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };

    window.addEventListener("keydown", onKeyDown);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      body.style.position = previousStyles.position;
      body.style.top = previousStyles.top;
      body.style.width = previousStyles.width;
      body.style.overflow = previousStyles.overflow;
      window.scrollTo(0, scrollY);
    };
  }, [open]);

  return (
    <>
      <motion.aside
        initial={{ opacity: 0, x: 28 }}
        animate={{
          opacity: 1,
          x: focused ? 0 : "calc(100% - 58px)",
          y: [0, -3, 0],
        }}
        whileHover={{ x: 0 }}
        transition={{
          x: { type: "spring", stiffness: 240, damping: 25 },
          y: { duration: 4.5, repeat: Infinity, ease: "easeInOut" },
        }}
        onFocusCapture={() => setFocused(true)}
        onBlurCapture={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
            setFocused(false);
          }
        }}
        className="fixed right-0 top-[42%] z-40 flex w-[min(340px,calc(100vw-0.75rem))] items-stretch gap-2"
      >
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label={`Open offer preview: ${offer.title}`}
          aria-haspopup="dialog"
          aria-expanded={open}
          className="flex w-[50px] shrink-0 flex-col items-center justify-center gap-3 rounded-2xl border border-[#FFD400]/25 bg-[#101820] py-4 text-[#FFD65A] shadow-[0_16px_45px_rgba(0,0,0,0.38)] outline-none transition-colors hover:bg-[#18232d] focus-visible:ring-2 focus-visible:ring-[#FFD400]"
        >
          <Sparkles size={17} strokeWidth={1.8} />
          <span className="rotate-180 text-[9px] font-bold uppercase tracking-[0.2em] [writing-mode:vertical-rl]">
            Special offer
          </span>
          <ChevronLeft size={14} className="opacity-70" />
        </button>

        <div className="relative min-w-0 flex-1 overflow-hidden rounded-2xl border border-[#FFD400]/20 bg-[#09131D]/95 p-4 shadow-[0_18px_55px_rgba(0,0,0,0.42)] backdrop-blur-2xl">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-12 -top-12 h-32 w-32 rounded-full bg-[#FFD400]/[0.09] blur-3xl"
          />

          <div className="relative">
            <div className="flex items-start justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FFD400]/25 bg-[#FFD400]/[0.08] px-2.5 py-1 text-[8px] font-bold uppercase tracking-[0.16em] text-[#FFD65A]">
                <Sparkles size={10} />
                {offer.badge || "A special offer"}
              </span>
              <button
                type="button"
                onClick={onDismiss}
                aria-label="Dismiss offer permanently"
                title="Hide this offer"
                className="-mr-1 -mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-white/40 transition hover:bg-white/[0.08] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFD400]"
              >
                <X size={14} />
              </button>
            </div>

            <button
              type="button"
              onClick={() => setOpen(true)}
              className="mt-3 block w-full text-left outline-none focus-visible:ring-2 focus-visible:ring-[#FFD400]"
            >
              <span className="block line-clamp-2 text-sm font-semibold leading-5 tracking-[-0.02em] text-white">
                {offer.title}
              </span>
              <span className="mt-1.5 block line-clamp-2 text-[11px] leading-5 text-white/50">
                {offer.shortDescription}
              </span>
              <span className="mt-3 flex items-center justify-between gap-2">
                <span className="flex min-w-0 items-center gap-1.5">
                  {price ? (
                    <strong className="text-sm text-[#FFD400]">{price}</strong>
                  ) : null}
                  {original ? (
                    <del className="text-[10px] text-white/35">{original}</del>
                  ) : null}
                </span>
                <span className="inline-flex shrink-0 items-center gap-1 text-[10px] font-bold text-[#FFD400]">
                  Quick preview <ArrowUpRight size={12} />
                </span>
              </span>
            </button>
          </div>
        </div>
      </motion.aside>

      <AnimatePresence>
        {open ? (
          <motion.div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-3 backdrop-blur-md sm:p-6"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) setOpen(false);
            }}
          >
            <motion.section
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
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close offer preview"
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
                  <strong className="text-3xl font-semibold text-[#FFD400]">
                    {price}
                  </strong>
                  {original ? (
                    <del className="text-sm text-white/35">{original}</del>
                  ) : null}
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
                  <h3 className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/40">
                    Offer highlights
                  </h3>
                  <ul className="mt-3 space-y-2">
                    {offer.highlights.map((item, index) => (
                      <li
                        key={index}
                        className="flex gap-2 text-xs leading-5 text-white/65"
                      >
                        <Check
                          size={14}
                          className="mt-0.5 shrink-0 text-[#FFD400]"
                        />
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {offer.includedFeatures.length > 0 ? (
                <div className="mt-6">
                  <h3 className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/40">
                    What's included
                  </h3>
                  <ul className="mt-3 space-y-2">
                    {offer.includedFeatures.map((item, index) => (
                      <li
                        key={index}
                        className="flex gap-2 text-xs leading-5 text-white/65"
                      >
                        <Check
                          size={14}
                          className="mt-0.5 shrink-0 text-[#FFD400]"
                        />
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {offer.termsAndConditions ? (
                <div className="mt-6 border-t border-white/[0.08] pt-5">
                  <h3 className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/40">
                    Terms & conditions
                  </h3>
                  <p className="mt-2 whitespace-pre-line text-[11px] leading-6 text-white/40">
                    {readableContent(offer.termsAndConditions)}
                  </p>
                </div>
              ) : null}

              <div className="mt-7 flex flex-col gap-2 sm:flex-row">
                <Link
                  href={`/offers/${encodeURIComponent(offer.slug)}`}
                  onClick={() => setOpen(false)}
                  className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-[#FFD400] px-5 text-xs font-bold text-black transition hover:bg-[#FFE04D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  Explore full offer <ArrowUpRight size={14} />
                </Link>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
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
