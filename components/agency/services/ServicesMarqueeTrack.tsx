"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, Layers3 } from "lucide-react";
import { useReducedMotion } from "framer-motion";
import { optimizeCloudinaryUrl } from "@/lib/cloudinary/optimize";

export type MarqueeService = {
  id: string;
  title: string;
  href: string;
  image: string | null;
  imageAlt: string;
};

export default function ServicesMarqueeTrack({ services }: { services: MarqueeService[] }) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const pointerX = useRef(0);
  const isDragging = useRef(false);
  const isPaused = useRef(false);
  const resumeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [dragging, setDragging] = useState(false);
  const reduceMotion = useReducedMotion();
  const loopItems = [...services, ...services];

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport || reduceMotion) return;

    let frame = 0;
    let previousTime = 0;

    const tick = (time: number) => {
      if (previousTime && !isPaused.current && !isDragging.current) {
        const delta = Math.min(time - previousTime, 32);
        viewport.scrollLeft += delta * 0.028;

        const loopWidth = viewport.scrollWidth / 2;
        if (loopWidth > 0 && viewport.scrollLeft >= loopWidth) {
          viewport.scrollLeft -= loopWidth;
        }
      }

      previousTime = time;
      frame = window.requestAnimationFrame(tick);
    };

    frame = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(frame);
      if (resumeTimer.current) window.clearTimeout(resumeTimer.current);
    };
  }, [reduceMotion, services.length]);

  const pauseForInteraction = () => {
    isPaused.current = true;
    if (resumeTimer.current) window.clearTimeout(resumeTimer.current);
  };

  const resumeAfterInteraction = () => {
    if (resumeTimer.current) window.clearTimeout(resumeTimer.current);
    resumeTimer.current = window.setTimeout(() => {
      isPaused.current = false;
      resumeTimer.current = null;
    }, 900);
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "touch") {
      // Let the browser handle native touch scrolling and momentum on phones.
      pauseForInteraction();
      return;
    }
    if (event.button !== 0) return;
    isDragging.current = true;
    pointerX.current = event.clientX;
    setDragging(true);
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging.current || !viewportRef.current) return;
    const delta = event.clientX - pointerX.current;
    viewportRef.current.scrollLeft -= delta;
    pointerX.current = event.clientX;
  };

  const stopDragging = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "touch") {
      resumeAfterInteraction();
      return;
    }
    isDragging.current = false;
    setDragging(false);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  return (
    <section
      aria-label="Explore our services"
      className="relative overflow-hidden border-y border-[#1D1D1D] bg-[#080808] py-5 sm:py-6"
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 z-10 w-10 bg-gradient-to-r from-[#080808] to-transparent sm:w-20" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-0 z-10 w-10 bg-gradient-to-l from-[#080808] to-transparent sm:w-20" />

      <div
        ref={viewportRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={stopDragging}
        onPointerCancel={stopDragging}
        onMouseEnter={pauseForInteraction}
        onMouseLeave={() => {
          if (!isDragging.current) isPaused.current = false;
        }}
        onScroll={resumeAfterInteraction}
        onFocus={() => { isPaused.current = true; }}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
            isPaused.current = false;
          }
        }}
        className={`flex overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${dragging ? "cursor-grabbing select-none" : "cursor-grab"}`}
        style={{ touchAction: "auto", scrollBehavior: "auto", WebkitOverflowScrolling: "touch" }}
      >
        <div className="flex w-max shrink-0 items-center gap-3 px-3 sm:gap-4 sm:px-5">
          {loopItems.map((service, index) => (
            <Link
              key={`${service.id}-${index}`}
              href={service.href}
              tabIndex={index >= services.length ? -1 : undefined}
              aria-hidden={index >= services.length ? true : undefined}
              draggable={false}
              className="group flex w-[218px] shrink-0 items-center gap-3 rounded-2xl border border-[#282828] bg-[#0D0D0D] p-2.5 transition-colors duration-300 hover:border-[#FFC400]/45 hover:bg-[#111111] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC400] sm:w-[260px] sm:gap-3.5 sm:p-3"
            >
              <span className="relative flex h-12 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/10 bg-[radial-gradient(circle_at_70%_20%,rgba(255,196,0,.2),transparent_55%),linear-gradient(145deg,#252525,#0C0C0C)] sm:h-14 sm:w-16">
                {service.image ? (
                  <Image
                    src={optimizeCloudinaryUrl(service.image, 240)}
                    alt={service.imageAlt}
                    fill
                    sizes="64px"
                    draggable={false}
                    className="object-cover transition-transform duration-500 group-hover:scale-110"
                  />
                ) : (
                  <Layers3 size={19} className="text-[#FFC400]" aria-hidden="true" />
                )}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[11px] font-semibold text-[#EAEAEA] sm:text-xs">{service.title}</span>
                <span className="mt-1 block text-[9px] uppercase tracking-[0.13em] text-[#666]">Explore service</span>
              </span>
              <ArrowUpRight size={14} className="shrink-0 text-[#555] transition-all duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#FFC400]" aria-hidden="true" />
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
