
"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowUpRight,
  ChevronDown,
  Menu,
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

type DesktopNavProps = {
  scrolled: boolean;
  siteName: string;
  tagline: string;
  logoUrl: string;
  logoAlt: string;
  whatsappUrl?: string;
  services: NavigationService[];
};

export default function DesktopNav({
  scrolled,
  siteName,
  tagline,
  logoUrl,
  logoAlt,
  whatsappUrl,
  services,
}: DesktopNavProps) {
  const [megaOpen, setMegaOpen] = useState(false);
  const [fullMenuOpen, setFullMenuOpen] = useState(false);

  const serviceGroups = groupNavigationServices(services);

  useEffect(() => {
    if (!megaOpen && !fullMenuOpen) return;

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setMegaOpen(false);
        setFullMenuOpen(false);
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [megaOpen, fullMenuOpen]);

  // Lock background scrolling while the fullscreen menu is open.
  useEffect(() => {
    if (!fullMenuOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [fullMenuOpen]);

  function closeAll() {
    setMegaOpen(false);
    setFullMenuOpen(false);
  }

  return (
    <>
      <div
        className={[
          "relative mx-auto hidden h-[78px] max-w-[1440px] items-center rounded-[26px] border px-5",
          "bg-[#08090B]/90 backdrop-blur-2xl transition-all duration-300 md:flex",
          scrolled
            ? "border-[#FFC400]/25 shadow-[0_18px_60px_rgba(0,0,0,0.5)]"
            : "border-white/[0.09] shadow-[0_10px_40px_rgba(0,0,0,0.2)]",
        ].join(" ")}
      >
        <Link
          href="/"
          aria-label={`${siteName} home`}
          className="group flex min-w-0 shrink-0 items-center rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-[#FFC400]"
        >
          <Image
            src={logoUrl}
            alt={logoAlt}
            width={176}
            height={52}
            priority
            sizes="176px"
            className="h-12 w-auto max-w-[176px] object-contain transition-transform duration-300 group-hover:scale-[1.025]"
          />

          <span className="ml-3 hidden min-w-0 lg:block">
            <span className="block bg-gradient-to-r from-white via-[#FFE08A] to-[#FFC400] bg-clip-text text-[15px] font-bold tracking-[-0.035em] text-transparent">
              {siteName}
            </span>
            <span className="mt-1 block truncate text-[8px] font-semibold uppercase tracking-[0.16em] text-white/45">
              {tagline}
            </span>
          </span>
        </Link>

        <nav
          aria-label="Main navigation"
          className="mx-auto flex h-full items-center gap-0.5 px-4"
        >
          {NAV_ITEMS.filter(
            (item) =>
              item.label !== "Services" &&
              item.label !== "Gallery" &&
              item.label !== "FAQ"
          ).map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="group relative rounded-full px-3 py-2.5 text-[12px] font-medium text-white/60 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC400]"
            >
              {item.label}
              <span className="absolute bottom-1 left-1/2 h-px w-0 -translate-x-1/2 bg-[#FFC400] transition-all duration-300 group-hover:w-1/2" />
            </Link>
          ))}

          <button
            type="button"
            onClick={() => {
              setMegaOpen((value) => !value);
              setFullMenuOpen(false);
            }}
            aria-expanded={megaOpen}
            aria-haspopup="true"
            className={[
              "inline-flex items-center gap-1.5 rounded-full px-3 py-2.5 text-[12px] font-semibold transition-colors",
              megaOpen
                ? "bg-[#FFC400]/10 text-[#FFC400]"
                : "text-white/65 hover:text-white",
            ].join(" ")}
          >
            Services
            <ChevronDown
              size={13}
              className={`transition-transform duration-300 ${
                megaOpen ? "rotate-180" : ""
              }`}
            />
          </button>
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          {whatsappUrl && (
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Chat with ${siteName} on WhatsApp`}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/[0.035] text-white/55 transition hover:border-[#FFC400]/40 hover:text-[#FFC400] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC400]"
            >
              <MessageCircle size={16} />
            </a>
          )}

          <Link
            href={NAV_CTA.href}
            className="group inline-flex h-11 items-center gap-2 rounded-full bg-[#FFC400] px-5 text-[12px] font-bold text-[#101010] shadow-[0_5px_25px_rgba(255,196,0,0.12)] transition-all hover:-translate-y-0.5 hover:bg-[#FFD43B] hover:shadow-[0_10px_35px_rgba(255,196,0,0.22)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC400] focus-visible:ring-offset-2 focus-visible:ring-offset-black"
          >
            Let's Talk
            <ArrowUpRight
              size={14}
              className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
            />
          </Link>

          <button
            type="button"
            onClick={() => {
              setFullMenuOpen(true);
              setMegaOpen(false);
            }}
            aria-label="Open full navigation"
            className="group flex h-11 items-center gap-2 rounded-full border border-white/10 bg-white/[0.035] px-3.5 text-white/75 transition hover:border-[#FFC400]/40 hover:bg-[#FFC400]/[0.06] hover:text-[#FFC400] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC400]"
          >
            <Menu
              size={17}
              className="transition-transform duration-500 group-hover:rotate-90"
            />
            <span className="text-[10px] font-semibold uppercase tracking-[0.15em]">
              Explore
            </span>
          </button>
        </div>

        <AnimatePresence>
          {megaOpen && (
            <>
              <motion.button
                type="button"
                aria-label="Close services menu"
                onClick={() => setMegaOpen(false)}
                className="fixed inset-0 z-[55] cursor-default"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              />

              <motion.div
                initial={{ opacity: 0, y: -12, rotateX: -7, scale: 0.985 }}
                animate={{ opacity: 1, y: 0, rotateX: 0, scale: 1 }}
                exit={{ opacity: 0, y: -8, rotateX: -4, scale: 0.985 }}
                transition={{
                  duration: 0.28,
                  ease: [0.22, 1, 0.36, 1],
                }}
                style={{ transformOrigin: "top center", perspective: 1200 }}
                className="absolute left-0 right-0 top-[calc(100%+14px)] z-[60] overflow-hidden rounded-[30px] border border-white/10 bg-[#090A0C]/[0.97] p-5 shadow-[0_35px_100px_rgba(0,0,0,0.72)] backdrop-blur-3xl"
              >
                <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-[#FFC400]/[0.08] blur-[100px]" />

                <div className="relative grid gap-5 lg:grid-cols-[0.78fr_2.2fr]">
                  <div className="flex flex-col justify-between rounded-[22px] border border-[#FFC400]/15 bg-gradient-to-br from-[#FFC400]/[0.10] via-white/[0.025] to-transparent p-6">
                    <div>
                      <span className="inline-flex items-center gap-2 text-[9px] font-bold uppercase tracking-[0.22em] text-[#FFC400]">
                        <Sparkles size={12} />
                        What we build
                      </span>

                      <h2 className="mt-5 max-w-xs text-3xl font-semibold leading-[1.05] tracking-[-0.05em] text-white">
                        Digital work, made to move business forward.
                      </h2>

                      <p className="mt-4 max-w-xs text-[12px] leading-6 text-white/50">
                        Explore our capabilities and jump straight to the
                        service that fits your next move.
                      </p>
                    </div>

                    <Link
                      href="/services"
                      onClick={closeAll}
                      className="mt-8 inline-flex w-fit items-center gap-2 rounded-full bg-[#FFC400] px-4 py-3 text-[11px] font-bold text-black transition hover:bg-[#FFD43B]"
                    >
                      Explore all services
                      <ArrowUpRight size={14} />
                    </Link>
                  </div>

                  <div className="grid max-h-[62vh] gap-3 overflow-y-auto pr-1 sm:grid-cols-2 xl:grid-cols-4">
                    {serviceGroups.map((group, groupIndex) => (
                      <div
                        key={group.id}
                        className="rounded-[20px] border border-white/[0.07] bg-white/[0.025] p-4 transition-colors hover:border-[#FFC400]/20 hover:bg-white/[0.04]"
                      >
                        <span className="text-[8px] font-bold uppercase tracking-[0.2em] text-[#FFC400]/75">
                          {group.eyebrow}
                        </span>

                        <h3 className="mt-2 text-[13px] font-semibold text-white">
                          {group.label}
                        </h3>

                        <p className="mt-2 min-h-[48px] text-[10px] leading-[1.6] text-white/40">
                          {group.description}
                        </p>

                        <div className="mt-3 space-y-1.5">
                          {group.services.map((service, serviceIndex) => (
                            <motion.div
                              key={service.slug}
                              initial={{ opacity: 0, y: 8 }}
                              animate={{ opacity: 1, y: 0 }}
                              transition={{
                                delay:
                                  groupIndex * 0.035 +
                                  serviceIndex * 0.025,
                                duration: 0.22,
                              }}
                              whileHover={{ x: 3 }}
                            >
                              <Link
                                href={`/services/${service.slug}`}
                                onClick={closeAll}
                                className="group/service flex items-start justify-between gap-2 rounded-lg px-2 py-2 text-[10px] font-medium leading-4 text-white/65 transition hover:bg-[#FFC400]/[0.07] hover:text-[#FFC400] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#FFC400]"
                              >
                                <span>{service.title}</span>
                                <ArrowUpRight
                                  size={11}
                                  className="mt-0.5 shrink-0 opacity-35 transition group-hover/service:opacity-100"
                                />
                              </Link>
                            </motion.div>
                          ))}
                        </div>
                      </div>
                    ))}

                    {services.length === 0 && (
                      <div className="col-span-full flex min-h-40 items-center justify-center rounded-2xl border border-dashed border-white/10 text-sm text-white/40">
                        Services are being updated. Explore the services
                        page.
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>
      </div>

      {/* Fullscreen Explore menu is rendered outside the transformed navbar. */}
      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {fullMenuOpen && (
              <motion.div
                className="fixed inset-0 z-[9999] block overflow-x-hidden overflow-y-auto overscroll-contain bg-[#060709] text-white"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.24 }}
                style={{
                  width: "100vw",
                  height: "100dvh",
                }}
              >
                <motion.div
                  initial={{ y: 22, scale: 0.985 }}
                  animate={{ y: 0, scale: 1 }}
                  exit={{ y: 12, scale: 0.99 }}
                  transition={{
                    duration: 0.38,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  className="relative mx-auto flex min-h-full w-full min-w-0 max-w-[1600px] flex-col overflow-x-hidden px-5 py-6 sm:px-8 sm:py-7 lg:px-14"
                >
                  <div className="pointer-events-none absolute -left-40 top-10 h-[520px] w-[520px] rounded-full bg-[#FFC400]/[0.055] blur-[150px]" />
                  <div className="pointer-events-none absolute -right-40 bottom-0 h-[480px] w-[480px] rounded-full bg-[#1E5A73]/[0.12] blur-[150px]" />

                  <div className="relative flex min-w-0 items-center justify-between gap-4 border-b border-white/10 pb-6">
                    <Link
                      href="/"
                      onClick={closeAll}
                      className="flex min-w-0 items-center gap-4 rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-[#FFC400]"
                    >
                      <Image
                        src={logoUrl}
                        alt={logoAlt}
                        width={176}
                        height={52}
                        className="h-12 w-auto max-w-[176px] shrink-0 object-contain"
                      />

                      <span className="hidden min-w-0 sm:block">
                        <span className="block bg-gradient-to-r from-white via-[#FFE08A] to-[#FFC400] bg-clip-text text-base font-bold tracking-[-0.035em] text-transparent">
                          {siteName}
                        </span>
                        <span className="mt-1 block max-w-[320px] truncate text-[9px] font-semibold uppercase tracking-[0.16em] text-white/40">
                          {tagline}
                        </span>
                      </span>
                    </Link>

                    <button
                      type="button"
                      onClick={() => setFullMenuOpen(false)}
                      aria-label="Close full navigation"
                      className="group flex h-12 shrink-0 items-center gap-3 rounded-full border border-white/10 px-4 text-white/65 transition hover:border-[#FFC400]/50 hover:text-[#FFC400] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC400]"
                    >
                      <span className="text-[10px] font-semibold uppercase tracking-[0.18em]">
                        Close menu
                      </span>
                      <motion.span
                        whileHover={{ rotate: 90 }}
                        transition={{ duration: 0.2 }}
                        className="flex"
                      >
                        <X size={18} />
                      </motion.span>
                    </button>
                  </div>

                  <div className="relative grid min-w-0 flex-1 content-center gap-10 py-10 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:gap-16">
                    <section className="min-w-0">
                      <span className="inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.24em] text-[#FFC400]">
                        <span className="h-px w-7 bg-[#FFC400]" />
                        Navigate / ADS
                      </span>

                      <h2 className="mt-5 max-w-2xl text-4xl font-semibold leading-[0.98] tracking-[-0.06em] sm:text-6xl xl:text-7xl">
                        Make your next move{" "}
                        <span className="text-[#FFC400]">count.</span>
                      </h2>

                      <nav
                        aria-label="Full site navigation"
                        className="mt-10 grid gap-x-8 gap-y-2 sm:grid-cols-2"
                      >
                        {NAV_ITEMS.map((item, index) => (
                          <motion.div
                            key={item.href}
                            initial={{ opacity: 0, x: -12 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{
                              delay: 0.04 + index * 0.035,
                              duration: 0.28,
                            }}
                          >
                            <Link
                              href={item.href}
                              onClick={closeAll}
                              className="group flex items-center justify-between border-b border-white/[0.08] py-3 text-xl font-medium tracking-[-0.035em] text-white/65 transition hover:border-[#FFC400]/35 hover:text-white sm:text-2xl"
                            >
                              <span className="flex items-center gap-4">
                                <span className="text-[9px] font-semibold tabular-nums tracking-widest text-white/25 group-hover:text-[#FFC400]">
                                  {String(index + 1).padStart(2, "0")}
                                </span>
                                {item.label}
                              </span>

                              <ArrowUpRight
                                size={17}
                                className="text-white/20 transition group-hover:-translate-y-1 group-hover:translate-x-1 group-hover:text-[#FFC400]"
                              />
                            </Link>
                          </motion.div>
                        ))}
                      </nav>
                    </section>

                    <aside className="flex min-w-0 flex-col justify-between gap-8 overflow-hidden rounded-[30px] border border-white/10 bg-white/[0.025] p-6 lg:p-8">
                      <div>
                        <span className="text-[9px] font-bold uppercase tracking-[0.22em] text-[#FFC400]">
                          Explore capabilities
                        </span>

                        <h3 className="mt-3 text-2xl font-semibold tracking-tight">
                          Find the right starting point.
                        </h3>

                        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                          {serviceGroups.map((group) => (
                            <div key={group.id}>
                              <p className="text-[9px] font-bold uppercase tracking-[0.15em] text-white/35">
                                {group.label}
                              </p>

                              <div className="mt-2 space-y-1.5">
                                {group.services.slice(0, 4).map((service) => (
                                  <Link
                                    key={service.slug}
                                    href={`/services/${service.slug}`}
                                    onClick={closeAll}
                                    className="group flex items-center justify-between gap-2 text-[11px] text-white/65 transition hover:text-[#FFC400]"
                                  >
                                    <span>{service.title}</span>
                                    <ArrowUpRight
                                      size={11}
                                      className="shrink-0 opacity-30 transition group-hover:opacity-100"
                                    />
                                  </Link>
                                ))}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="rounded-[22px] bg-[#FFC400] p-5 text-black">
                        <span className="text-[9px] font-bold uppercase tracking-[0.2em] text-black/55">
                          Have a project in mind?
                        </span>

                        <p className="mt-2 text-2xl font-semibold leading-tight tracking-[-0.04em]">
                          Let's turn the idea into something real.
                        </p>

                        <Link
                          href={NAV_CTA.href}
                          onClick={closeAll}
                          className="mt-5 inline-flex items-center gap-2 rounded-full bg-black px-4 py-3 text-[11px] font-bold text-white transition hover:bg-[#202020]"
                        >
                          Start a conversation
                          <ArrowUpRight size={14} />
                        </Link>
                      </div>
                    </aside>
                  </div>

                  <div className="relative flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-5 text-[9px] font-medium uppercase tracking-[0.18em] text-white/30">
                    <span>{siteName}</span>
                    <span>Digital experiences with intent</span>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </>
  );
}
