
"use client";

import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowUpRight,
  ChevronRight,
  MessageCircle,
  Sparkles,
  X,
} from "lucide-react";

import {
  NAV_CTA,
  NAV_ITEMS,
  groupNavigationServices,
  type NavigationService,
} from "./NavItems";

type MobileNavProps = {
  open: boolean;
  onClose: () => void;
  siteName: string;
  logoUrl: string;
  logoAlt: string;
  whatsappUrl?: string;
  services: NavigationService[];
};

export default function MobileNav({
  open,
  onClose,
  siteName,
  logoUrl,
  logoAlt,
  whatsappUrl,
  services,
}: MobileNavProps) {
  const serviceGroups = groupNavigationServices(services);
  const reduceMotion = useReducedMotion();

  const panelTransition = reduceMotion
    ? { duration: 0.01 }
    : { duration: 0.36, ease: [0.16, 1, 0.3, 1] as [number, number, number, number] };

  return (
    <AnimatePresence>
      {open && (
        <>
          {/* Backdrop */}
          <motion.button
            type="button"
            aria-label="Close navigation"
            onClick={onClose}
            className="fixed inset-0 z-[60] bg-black/75 backdrop-blur-sm md:hidden"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={reduceMotion ? { duration: 0.01 } : { duration: 0.24 }}
          />

          {/* Navigation panel */}
          <motion.aside
            id="mobile-navigation"
            aria-label="Mobile navigation"
            initial={{ x: "-100%" }}
            animate={{ x: 0 }}
            exit={{ x: "-100%" }}
            transition={panelTransition}
            style={{ willChange: "transform" }}
            className="fixed inset-y-0 left-0 z-[70] flex h-[100dvh] w-full flex-col overflow-hidden border-r border-white/10 bg-[#070809] shadow-[25px_0_100px_rgba(0,0,0,0.6)] md:hidden"
          >
            {/* Ambient background */}
            <div className="pointer-events-none absolute -left-32 top-20 h-72 w-72 rounded-full bg-[#FFC400]/[0.08] blur-[100px]" />
            <div className="pointer-events-none absolute -right-32 bottom-20 h-72 w-72 rounded-full bg-[#1E5A73]/[0.12] blur-[100px]" />

            {/* Premium brand header */}
            <div className="relative flex shrink-0 items-center justify-between gap-3 border-b border-white/[0.08] px-5 pb-4 pt-[max(1.1rem,env(safe-area-inset-top))]">
              <Link
                href="/"
                onClick={onClose}
                aria-label={`${siteName} home`}
                className="group flex min-w-0 flex-1 items-center gap-3 rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-[#FFC400]"
              >
                <div className="flex h-[52px] w-[58px] shrink-0 items-center justify-center">
                  <Image
                    src={logoUrl}
                    alt={logoAlt}
                    width={144}
                    height={56}
                    priority
                    sizes="144px"
                    className="h-[50px] w-full object-contain"
                  />
                </div>

                <div className="min-w-0">
                  <span className="block truncate bg-gradient-to-r from-white via-white to-white/75 bg-clip-text text-[14px] font-bold leading-tight tracking-[-0.045em] text-transparent">
                    {siteName}
                  </span>
                  <span className="mt-1 block text-[8px] font-bold uppercase tracking-[0.24em] text-[#FFC400]">
                    Digital Solutions
                  </span>
                </div>
              </Link>

              <motion.button
                type="button"
                onClick={onClose}
                aria-label="Close navigation menu"
                whileTap={{ scale: 0.9, rotate: -12 }}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-white transition hover:border-[#FFC400]/40 hover:text-[#FFC400] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC400]"
              >
                <X size={19} />
              </motion.button>
            </div>

            {/* Scrollable navigation content */}
            <div className="relative min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-8 pt-7">
              <motion.div
                initial="hidden"
                animate="show"
                variants={{
                  hidden: {},
                  show: {
                    transition: {
                      staggerChildren: reduceMotion ? 0 : 0.025,
                      delayChildren: reduceMotion ? 0 : 0.07,
                    },
                  },
                }}
              >
                {/* Intro */}
                <motion.div
                  variants={{
                    hidden: { opacity: 0, y: reduceMotion ? 0 : 8 },
                    show: {
                      opacity: 1,
                      y: 0,
                      transition: {
                        duration: reduceMotion ? 0.01 : 0.24,
                        ease: "easeOut",
                      },
                    },
                  }}
                  className="mb-7"
                >
                  <span className="inline-flex items-center gap-2 text-[9px] font-bold uppercase tracking-[0.22em] text-[#FFC400]">
                    <Sparkles size={12} />
                    The ADS experience
                  </span>

                  <h2 className="mt-3 max-w-sm text-[34px] font-semibold leading-[0.98] tracking-[-0.055em] text-white">
                    Where would you like to{" "}
                    <span className="text-[#FFC400]">go?</span>
                  </h2>
                </motion.div>

                {/* Main navigation */}
                <nav
                  aria-label="Mobile site navigation"
                  className="grid grid-cols-2 gap-x-4"
                >
                  {NAV_ITEMS.map((item, index) => (
                    <motion.div
                      key={item.href}
                      variants={{
                        hidden: {
                          opacity: 0,
                          x: reduceMotion ? 0 : -6,
                        },
                        show: {
                          opacity: 1,
                          x: 0,
                          transition: {
                            duration: reduceMotion ? 0.01 : 0.2,
                            ease: "easeOut",
                          },
                        },
                      }}
                    >
                      <Link
                        href={item.href}
                        onClick={onClose}
                        className="group flex min-h-[54px] items-center justify-between border-b border-white/[0.08] py-3 text-[15px] font-medium tracking-[-0.02em] text-white/75 transition hover:text-[#FFC400] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC400]"
                      >
                        <span className="flex min-w-0 items-center gap-2.5">
                          <span className="text-[8px] tabular-nums text-white/25">
                            {String(index + 1).padStart(2, "0")}
                          </span>

                          <span className="truncate">{item.label}</span>
                        </span>

                        <ChevronRight
                          size={14}
                          className="shrink-0 text-white/20 transition group-hover:translate-x-1 group-hover:text-[#FFC400]"
                        />
                      </Link>
                    </motion.div>
                  ))}
                </nav>

                {/* Service finder */}
                <motion.section
                  variants={{
                    hidden: { opacity: 0, y: 12 },
                    show: { opacity: 1, y: 0 },
                  }}
                  className="mt-8 rounded-[24px] border border-white/[0.09] bg-white/[0.025] p-4"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <span className="text-[8px] font-bold uppercase tracking-[0.2em] text-[#FFC400]">
                        Quick service finder
                      </span>

                      <h3 className="mt-1 text-[17px] font-semibold tracking-tight text-white">
                        Explore what we do
                      </h3>
                    </div>

                    <Link
                      href="/services"
                      onClick={onClose}
                      className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 text-white/60 transition hover:border-[#FFC400]/40 hover:text-[#FFC400]"
                      aria-label="View all services"
                    >
                      <ArrowUpRight size={15} />
                    </Link>
                  </div>

                  <div className="mt-4 space-y-4">
                    {serviceGroups.map((group) => (
                      <div key={group.id}>
                        <p className="mb-2 text-[8px] font-bold uppercase tracking-[0.17em] text-white/35">
                          {group.label}
                        </p>

                        <div className="grid grid-cols-2 gap-2">
                          {group.services.map((service) => (
                            <Link
                              key={service.slug}
                              href={`/services/${service.slug}`}
                              onClick={onClose}
                              className="group flex min-h-10 items-center justify-between gap-1 rounded-xl border border-white/[0.07] bg-black/20 px-2.5 py-2 text-[10px] font-medium leading-4 text-white/65 transition hover:border-[#FFC400]/25 hover:bg-[#FFC400]/[0.06] hover:text-[#FFC400]"
                            >
                              <span>{service.title}</span>

                              <ArrowUpRight
                                size={10}
                                className="shrink-0 opacity-30 group-hover:opacity-100"
                              />
                            </Link>
                          ))}
                        </div>
                      </div>
                    ))}

                    {services.length === 0 && (
                      <p className="text-xs text-white/40">
                        Our service list is being refreshed.
                      </p>
                    )}
                  </div>
                </motion.section>
              </motion.div>
            </div>

            {/* Fixed bottom actions */}
            <div className="relative shrink-0 border-t border-white/[0.08] bg-[#070809]/95 px-5 pb-[max(1.1rem,env(safe-area-inset-bottom))] pt-4 backdrop-blur-xl">
              <div className="grid grid-cols-2 gap-2">
                {whatsappUrl && (
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={onClose}
                    className="flex h-12 items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.035] text-[11px] font-semibold text-white/75 transition hover:border-[#FFC400]/40 hover:text-[#FFC400]"
                  >
                    <MessageCircle size={15} />
                    WhatsApp
                  </a>
                )}

                <Link
                  href={NAV_CTA.href}
                  onClick={onClose}
                  className="flex h-12 items-center justify-center gap-2 rounded-xl bg-[#FFC400] text-[11px] font-bold text-black transition hover:bg-[#FFD43B]"
                >
                  Let's Talk
                  <ArrowUpRight size={14} />
                </Link>
              </div>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
