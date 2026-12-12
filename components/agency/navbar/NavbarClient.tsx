"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Menu, X } from "lucide-react";

import DesktopNav from "./DesktopNav";
import MobileNav from "./MobileNav";
import OfferAnnouncementBar from "./OfferAnnouncementBar";
import type { ActiveOffer } from "@/lib/offers/getActiveOffer";
import type { NavigationService } from "./NavItems";

type NavbarClientProps = {
  siteName: string;
  tagline: string;
  logoUrl: string;
  logoAlt: string;
  whatsappUrl?: string;
  offer: ActiveOffer | null;
  services: NavigationService[];
};

export default function NavbarClient({ siteName, tagline, logoUrl, logoAlt, whatsappUrl, offer, services }: NavbarClientProps) {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [offerVisible, setOfferVisible] = useState(false);
  const [offerReady, setOfferReady] = useState(false);
  const offerDismissKey = offer ? `ads-dismissed-offer:${offer.slug}` : "";

  useEffect(() => {
    let ticking = false;
    const handleScroll = () => {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(() => {
        setScrolled(window.scrollY > 24);
        ticking = false;
      });
    };
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    if (!offer) {
      setOfferVisible(false);
      setOfferReady(true);
      return;
    }
    try {
      setOfferVisible(window.localStorage.getItem(offerDismissKey) !== "1");
    } catch {
      setOfferVisible(true);
    }
    setOfferReady(true);
  }, [offer, offerDismissKey]);

  useEffect(() => {
    if (!menuOpen) {
      document.body.style.overflow = "";
      return;
    }
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = ""; };
  }, [menuOpen]);

  useEffect(() => {
    if (!menuOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [menuOpen]);

  function dismissOffer() {
    setOfferVisible(false);
    if (!offerDismissKey) return;
    try { window.localStorage.setItem(offerDismissKey, "1"); } catch { /* Storage may be unavailable. */ }
  }

  const showOffer = pathname === "/" && Boolean(offer) && offerReady && offerVisible;

  return (
    <>
      {showOffer && offer && <OfferAnnouncementBar offer={offer} onDismiss={dismissOffer} />}

      <header className={["fixed left-1/2 top-3 z-50 w-[calc(100%-1.25rem)] -translate-x-1/2 sm:top-4 sm:w-[calc(100%-2rem)]", "transition-[top] duration-300"].join(" ")}>
        <DesktopNav scrolled={scrolled} siteName={siteName} tagline={tagline} logoUrl={logoUrl} logoAlt={logoAlt} whatsappUrl={whatsappUrl} services={services} />

        <div className={["flex h-[62px] items-center justify-between rounded-[22px] border px-3", "bg-[#090909]/90 backdrop-blur-2xl transition-all duration-300 md:hidden", scrolled ? "border-[#FFC400]/25 shadow-[0_14px_45px_rgba(0,0,0,0.5)]" : "border-white/10"].join(" ")}>
          <Link href="/" onClick={() => setMenuOpen(false)} aria-label={`${siteName} home`} className="flex h-11 min-w-0 flex-1 items-center gap-2 rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-[#FFC400]">
            <Image src={logoUrl} alt={logoAlt} width={112} height={44} priority sizes="112px" className="h-9 w-auto max-w-[112px] shrink-0 object-contain" />
            <span className="min-w-0 truncate text-[10px] font-semibold leading-tight tracking-[-0.02em] text-white/85">{siteName}</span>
          </Link>
          <button type="button" onClick={() => setMenuOpen((current) => !current)} aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"} aria-expanded={menuOpen} aria-controls="mobile-navigation" className="group relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-white transition-colors hover:border-[#FFC400]/50 hover:text-[#FFC400] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC400]">
            <motion.span aria-hidden="true" animate={{ rotate: menuOpen ? 180 : 0, scale: menuOpen ? 0.92 : 1 }} transition={{ type: "spring", stiffness: 260, damping: 18 }}>
              <AnimatePresence mode="wait" initial={false}>
                {menuOpen ? <motion.span key="close" initial={{ opacity: 0, rotate: -70, scale: 0.6 }} animate={{ opacity: 1, rotate: 0, scale: 1 }} exit={{ opacity: 0, rotate: 70, scale: 0.6 }} transition={{ duration: 0.16 }} className="flex"><X size={20} strokeWidth={1.8} /></motion.span> : <motion.span key="menu" initial={{ opacity: 0, rotate: 70, scale: 0.6 }} animate={{ opacity: 1, rotate: 0, scale: 1 }} exit={{ opacity: 0, rotate: -70, scale: 0.6 }} transition={{ duration: 0.16 }} className="flex"><Menu size={20} strokeWidth={1.8} /></motion.span>}
              </AnimatePresence>
            </motion.span>
            <span className="pointer-events-none absolute inset-0 rounded-full bg-[#FFC400]/0 transition group-hover:bg-[#FFC400]/[0.06]" />
          </button>
        </div>
      </header>

      <MobileNav open={menuOpen} onClose={() => setMenuOpen(false)} siteName={siteName} logoUrl={logoUrl} logoAlt={logoAlt} whatsappUrl={whatsappUrl} services={services} />
    </>
  );
}
