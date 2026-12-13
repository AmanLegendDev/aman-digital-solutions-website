"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight, Layers3 } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { optimizeCloudinaryUrl } from "@/lib/cloudinary/optimize";

export type MarqueeService = {
  id: string;
  title: string;
  href: string;
  image: string | null;
  imageAlt: string;
};

export default function ServicesMarqueeTrack({ services }: { services: MarqueeService[] }) {
  const [fast, setFast] = useState(false);
  const reduceMotion = useReducedMotion();
  const loopItems = [...services, ...services];

  return (
    <section
      aria-label="Explore our services"
      className="relative overflow-hidden border-y border-[#1D1D1D] bg-[#080808] py-5 sm:py-6"
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 z-10 w-10 bg-gradient-to-r from-[#080808] to-transparent sm:w-20" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-0 z-10 w-10 bg-gradient-to-l from-[#080808] to-transparent sm:w-20" />

      <div
        data-fast={fast}
        onPointerDown={() => setFast(true)}
        onPointerUp={() => setFast(false)}
        onPointerCancel={() => setFast(false)}
        onPointerLeave={() => setFast(false)}
        className="ads-services-marquee"
      >
        <motion.div
          className="ads-services-track flex w-max items-center gap-3 px-3 sm:gap-4 sm:px-5"
          animate={reduceMotion ? undefined : { x: ["0%", "-50%"] }}
          transition={reduceMotion ? undefined : { duration: fast ? 15 : 42, ease: "linear", repeat: Infinity }}
        >
          {loopItems.map((service, index) => (
            <Link
              key={`${service.id}-${index}`}
              href={service.href}
              tabIndex={index >= services.length ? -1 : undefined}
              aria-hidden={index >= services.length ? true : undefined}
              className="group flex w-[218px] shrink-0 items-center gap-3 rounded-2xl border border-[#282828] bg-[#0D0D0D] p-2.5 transition-colors duration-300 hover:border-[#FFC400]/45 hover:bg-[#111111] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC400] sm:w-[260px] sm:gap-3.5 sm:p-3"
            >
              <span className="relative flex h-12 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-white/10 bg-[radial-gradient(circle_at_70%_20%,rgba(255,196,0,.2),transparent_55%),linear-gradient(145deg,#252525,#0C0C0C)] sm:h-14 sm:w-16">
                {service.image ? (
                  <Image
                    src={optimizeCloudinaryUrl(service.image, 240)}
                    alt={service.imageAlt}
                    fill
                    sizes="64px"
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
        </motion.div>
      </div>

      <style jsx>{`
        @media (prefers-reduced-motion: reduce) {
          .ads-services-track { transform: none !important; }
        }
      `}</style>
    </section>
  );
}
