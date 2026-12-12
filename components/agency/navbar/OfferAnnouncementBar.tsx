"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, Check, Sparkles, X } from "lucide-react";
import type { ActiveOffer } from "@/lib/offers/getActiveOffer";

type Props = { offer: ActiveOffer; onDismiss: () => void };

function formatPrice(price?: number) {
  if (typeof price !== "number") return null;
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(price);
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
  const price = formatPrice(offer.offerPrice);
  const original = formatPrice(offer.originalPrice);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    <>
      <motion.aside initial={{ opacity: 0, y: -8, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} className="fixed right-3 top-[88px] z-40 w-[min(290px,calc(100vw-1.5rem))] sm:right-5 md:top-[108px]">
        <div className="relative overflow-hidden rounded-[20px] border border-[#FFC400]/20 bg-[#0A0B0D]/95 p-3.5 shadow-[0_18px_55px_rgba(0,0,0,0.42)] backdrop-blur-2xl">
          <div aria-hidden="true" className="pointer-events-none absolute -right-12 -top-12 h-32 w-32 rounded-full bg-[#FFC400]/[0.10] blur-3xl" />
          <div className="relative flex items-start gap-3">
            <button type="button" onClick={() => setOpen(true)} aria-label={`View offer: ${offer.title}`} className="min-w-0 flex-1 text-left outline-none focus-visible:ring-2 focus-visible:ring-[#FFC400]">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FFC400]/25 bg-[#FFC400]/[0.08] px-2 py-1 text-[8px] font-bold uppercase tracking-[0.16em] text-[#FFD65A]"><Sparkles size={10} /> {offer.badge || "A special offer"}</span>
              <span className="mt-2 block line-clamp-2 text-[13px] font-semibold leading-5 text-white">{offer.title}</span>
              <span className="mt-1 block line-clamp-2 text-[10px] leading-4 text-white/45">{offer.shortDescription}</span>
              <span className="mt-3 flex items-center justify-between gap-2">
                <span className="flex min-w-0 items-center gap-1.5">{price && <strong className="text-[12px] text-[#FFC400]">{price}</strong>}{original && <del className="text-[9px] text-white/30">{original}</del>}</span>
                <span className="inline-flex shrink-0 items-center gap-1 text-[9px] font-bold text-[#FFC400]">View details <ArrowUpRight size={12} /></span>
              </span>
            </button>
            <button type="button" onClick={onDismiss} aria-label="Dismiss offer" title="Hide this offer" className="relative -mr-1 -mt-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-white/35 transition hover:bg-white/[0.08] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC400]"><X size={14} /></button>
          </div>
        </div>
      </motion.aside>

      <AnimatePresence>
        {open && (
          <motion.div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onMouseDown={(event) => { if (event.target === event.currentTarget) setOpen(false); }}>
            <motion.section role="dialog" aria-modal="true" aria-labelledby="active-offer-title" initial={{ opacity: 0, y: 14, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 8, scale: 0.98 }} className="relative max-h-[min(82vh,720px)] w-full max-w-lg overflow-y-auto rounded-[26px] border border-[#FFC400]/20 bg-[#0B0D10] p-6 shadow-[0_35px_100px_rgba(0,0,0,0.65)] sm:p-8">
              <button type="button" onClick={() => setOpen(false)} aria-label="Close offer details" className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full border border-white/10 text-white/55 transition hover:border-[#FFC400]/40 hover:text-white"><X size={17} /></button>
              <span className="inline-flex items-center gap-2 rounded-full border border-[#FFC400]/25 bg-[#FFC400]/[0.08] px-3 py-1.5 text-[9px] font-bold uppercase tracking-[0.18em] text-[#FFD65A]"><Sparkles size={12} /> {offer.badge || "Special offer"}</span>
              <h2 id="active-offer-title" className="mt-5 pr-8 text-2xl font-semibold leading-tight tracking-[-0.04em] text-white sm:text-3xl">{offer.title}</h2>
              <p className="mt-3 text-sm leading-7 text-white/55">{offer.shortDescription}</p>
              {price && <div className="mt-5 flex flex-wrap items-baseline gap-3"><strong className="text-3xl font-semibold text-[#FFC400]">{price}</strong>{original && <del className="text-sm text-white/35">{original}</del>}{offer.discountLabel && <span className="rounded-full bg-[#FFC400]/10 px-2.5 py-1 text-[10px] font-bold text-[#FFD65A]">{offer.discountLabel}</span>}</div>}
              {offer.description && <div className="mt-6 whitespace-pre-line border-t border-white/[0.08] pt-5 text-sm leading-7 text-white/70">{readableContent(offer.description)}</div>}
              {offer.highlights.length > 0 && <div className="mt-6"><h3 className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/40">Offer highlights</h3><ul className="mt-3 space-y-2">{offer.highlights.map((item, index) => <li key={index} className="flex gap-2 text-xs leading-5 text-white/65"><Check size={14} className="mt-0.5 shrink-0 text-[#FFC400]" />{item}</li>)}</ul></div>}
              {offer.includedFeatures.length > 0 && <div className="mt-6"><h3 className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/40">What's included</h3><ul className="mt-3 space-y-2">{offer.includedFeatures.map((item, index) => <li key={index} className="flex gap-2 text-xs leading-5 text-white/65"><Check size={14} className="mt-0.5 shrink-0 text-[#FFC400]" />{item}</li>)}</ul></div>}
              {offer.termsAndConditions && <div className="mt-6 border-t border-white/[0.08] pt-5"><h3 className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/40">Terms & conditions</h3><p className="mt-2 whitespace-pre-line text-[11px] leading-6 text-white/40">{readableContent(offer.termsAndConditions)}</p></div>}
              <div className="mt-7 flex flex-col gap-2 sm:flex-row"><Link href={`/offers/${encodeURIComponent(offer.slug)}`} onClick={() => setOpen(false)} className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-[#FFC400] px-5 text-xs font-bold text-black transition hover:bg-[#FFD43B]">Explore full offer <ArrowUpRight size={14} /></Link><button type="button" onClick={() => setOpen(false)} className="h-11 rounded-full border border-white/10 px-5 text-xs font-semibold text-white/65 transition hover:border-white/25 hover:text-white">Close</button></div>
            </motion.section>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
