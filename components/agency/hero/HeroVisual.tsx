"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, BarChart3, Globe2, Layers3, ShoppingBag, Sparkles } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";

type HeroVisualProps = {
  siteName: string;
  tagline: string;
  city: string;
};

export default function HeroVisual({ siteName, tagline, city }: HeroVisualProps) {
  const reduceMotion = useReducedMotion();

  const floatTransition = (duration: number, delay: number) => ({
    duration: reduceMotion ? 0 : duration,
    delay: reduceMotion ? 0 : delay,
    repeat: reduceMotion ? 0 : Infinity,
    repeatType: "mirror" as const,
    ease: "easeInOut" as const,
  });

  return (
    <div className="relative mx-auto w-full max-w-[700px] pb-5 sm:pb-7">
      <div aria-hidden="true" className="absolute -inset-8 rounded-[40px] bg-[#FFC400]/[0.055] blur-[85px]" />

      <motion.div
        initial={false}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.8, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
        className="relative overflow-hidden rounded-[26px] border border-[#292929] bg-[#0A0A0A] shadow-[0_35px_110px_rgba(0,0,0,0.55)] sm:rounded-[34px]"
      >
        <div className="relative aspect-[5/4] overflow-hidden sm:aspect-[5/4] lg:aspect-[1/1]">
          <Image
            src="/hero.jpg"
            alt={`Aman Digital Solutions creative workspace in ${city}`}
            fill
            priority
            sizes="(max-width: 1024px) 92vw, 54vw"
            className="object-cover object-center opacity-55"
          />
          <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-br from-[#050505]/55 via-[#050505]/25 to-[#050505]/85" />
          <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(circle_at_78%_18%,rgba(255,196,0,0.19),transparent_34%)]" />

          <div className="absolute inset-0 flex flex-col justify-between p-4 sm:p-6 lg:p-7">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 rounded-full border border-white/10 bg-black/40 px-3 py-2 backdrop-blur-xl">
                <span className="h-1.5 w-1.5 rounded-full bg-[#FFC400] shadow-[0_0_12px_rgba(255,196,0,.8)]" />
                <span className="text-[9px] font-semibold uppercase tracking-[0.18em] text-white/80">Digital studio / 01</span>
              </div>
              <span className="hidden rounded-full border border-white/10 bg-black/35 px-3 py-2 text-[9px] uppercase tracking-[0.16em] text-white/60 backdrop-blur-xl sm:inline-flex">Design · Build · Grow</span>
            </div>

            <motion.div
              animate={reduceMotion ? undefined : { y: [0, -7, 0] }}
              transition={floatTransition(6, 0.2)}
              className="mx-auto w-[92%] max-w-[480px] overflow-hidden rounded-xl border border-white/15 bg-[#0B0D10]/90 shadow-[0_24px_80px_rgba(0,0,0,.55)] backdrop-blur-2xl sm:rounded-2xl"
            >
              <div className="flex h-8 items-center gap-1.5 border-b border-white/10 bg-white/[0.035] px-3">
                <span className="h-1.5 w-1.5 rounded-full bg-[#F87171]/80" />
                <span className="h-1.5 w-1.5 rounded-full bg-[#FBBF24]/80" />
                <span className="h-1.5 w-1.5 rounded-full bg-[#4ADE80]/80" />
                <div className="ml-2 h-3.5 flex-1 rounded bg-white/[0.06]" />
                <Globe2 size={11} className="text-white/35" />
              </div>
              <div className="grid grid-cols-[1fr_0.78fr] gap-3 p-3 sm:gap-4 sm:p-5">
                <div className="flex flex-col justify-between">
                  <div>
                    <p className="text-[8px] font-semibold uppercase tracking-[0.2em] text-[#FFC400] sm:text-[9px]">Built for what’s next</p>
                    <p className="mt-2 text-lg font-semibold leading-[1.05] tracking-[-0.045em] text-white sm:mt-3 sm:text-3xl">Ideas into<br /><span className="text-[#FFC400]">experiences.</span></p>
                    <p className="mt-2 max-w-[190px] text-[8px] leading-4 text-white/45 sm:mt-3 sm:text-[10px] sm:leading-5">Thoughtful digital products, crafted around real business goals.</p>
                  </div>
                  <Link href="/projects" className="mt-4 inline-flex w-fit items-center gap-2 rounded-full bg-[#FFC400] px-3 py-1.5 text-[8px] font-bold text-black focus-visible:outline focus-visible:outline-2 sm:text-[9px]">Explore the work <ArrowUpRight size={11} /></Link>
                </div>
                <div className="relative min-h-[132px] overflow-hidden rounded-lg border border-white/10 bg-[linear-gradient(145deg,#1b2026,#0a0c0f_65%)] p-2 sm:min-h-[190px] sm:p-3">
                  <div className="absolute -right-8 -top-8 h-28 w-28 rounded-full bg-[#FFC400]/15 blur-2xl" />
                  <div className="relative flex h-full flex-col justify-between">
                    <div className="flex items-center justify-between">
                      <span className="text-[7px] uppercase tracking-[0.15em] text-white/40">Interface preview</span>
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                    </div>
                    <div className="space-y-2">
                      <div className="h-12 rounded-md border border-white/10 bg-white/[0.04] p-2 sm:h-16">
                        <div className="h-1 w-1/3 rounded bg-[#FFC400]/70" />
                        <div className="mt-2 flex h-5 items-end gap-1 sm:h-8">
                          {[35, 58, 42, 78, 62, 92, 70, 100].map((height, index) => <span key={index} className="flex-1 rounded-t-sm bg-gradient-to-t from-[#9B7400]/40 to-[#FFC400]/90" style={{ height: `${height}%` }} />)}
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div className="h-7 rounded-md border border-white/10 bg-white/[0.04]" />
                        <div className="h-7 rounded-md border border-white/10 bg-white/[0.04]" />
                      </div>
                    </div>
                    <div className="h-1 w-2/3 rounded-full bg-white/10" />
                  </div>
                </div>
              </div>
              <div className="flex items-center justify-between border-t border-white/10 px-3 py-2 sm:px-5">
                <span className="text-[7px] uppercase tracking-[0.16em] text-white/35 sm:text-[8px]">{siteName}</span>
                <span className="text-[7px] text-white/35 sm:text-[8px]">{tagline}</span>
              </div>
            </motion.div>

            <div className="flex items-end justify-between gap-3">
              <motion.div
                animate={reduceMotion ? undefined : { y: [0, 6, 0] }}
                transition={floatTransition(5.2, 0.7)}
                className="flex items-center gap-2 rounded-xl border border-white/10 bg-black/50 px-3 py-2.5 backdrop-blur-xl sm:gap-3 sm:px-4 sm:py-3"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#FFC400]/10 text-[#FFC400]"><Layers3 size={15} /></span>
                <span><span className="block text-[8px] uppercase tracking-[0.13em] text-white/40">What we create</span><span className="mt-0.5 block text-[10px] font-semibold text-white sm:text-xs">Websites & systems</span></span>
              </motion.div>
              <motion.div
                animate={reduceMotion ? undefined : { y: [0, -5, 0] }}
                transition={floatTransition(5.8, 0.4)}
                className="hidden items-center gap-2 rounded-xl border border-white/10 bg-black/50 px-3 py-2.5 backdrop-blur-xl sm:flex sm:gap-3 sm:px-4 sm:py-3"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#FFC400]/10 text-[#FFC400]"><ShoppingBag size={15} /></span>
                <span><span className="block text-[8px] uppercase tracking-[0.13em] text-white/40">Built around</span><span className="mt-0.5 block text-xs font-semibold text-white">Your business</span></span>
              </motion.div>
            </div>
          </div>
        </div>
      </motion.div>

      <motion.div
        aria-hidden="true"
        animate={reduceMotion ? undefined : { y: [0, -8, 0], rotate: [0, 4, 0] }}
        transition={floatTransition(6.5, 0.3)}
        className="absolute -bottom-1 -left-2 z-10 flex h-12 w-12 items-center justify-center rounded-2xl border border-[#FFC400]/25 bg-[#0B0B0B] text-[#FFC400] shadow-[0_16px_45px_rgba(0,0,0,.5)] sm:-bottom-2 sm:-left-4 sm:h-16 sm:w-16"
      >
        <Sparkles size={21} />
      </motion.div>

      <motion.div
        aria-hidden="true"
        animate={reduceMotion ? undefined : { y: [0, 7, 0] }}
        transition={floatTransition(5.5, 0.9)}
        className="absolute -right-1 top-[18%] z-10 hidden rounded-2xl border border-white/10 bg-[#0B0B0B]/90 p-3 shadow-xl backdrop-blur-xl sm:block"
      >
        <div className="flex items-center gap-2"><BarChart3 size={15} className="text-[#FFC400]" /><span className="text-[9px] font-medium text-white/75">Digital, made useful.</span></div>
      </motion.div>
    </div>
  );
}
