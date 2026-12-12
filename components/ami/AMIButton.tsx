"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { motion } from "framer-motion";
import { Grip, Sparkles } from "lucide-react";

type Props = { onClick: () => void };
type Position = { left: number; top: number };

export default function AMIButton({ onClick }: Props) {
  const [position, setPosition] = useState<Position | null>(null);
  const dragOrigin = useRef<{ pointerX: number; pointerY: number; left: number; top: number } | null>(null);
  const didDrag = useRef(false);

  function handlePointerDown(event: React.PointerEvent<HTMLButtonElement>) {
    if (event.button !== 0) return;
    const rect = event.currentTarget.getBoundingClientRect();
    dragOrigin.current = { pointerX: event.clientX, pointerY: event.clientY, left: rect.left, top: rect.top };
    didDrag.current = false;
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function handlePointerMove(event: React.PointerEvent<HTMLButtonElement>) {
    if (!dragOrigin.current || !event.currentTarget.hasPointerCapture(event.pointerId)) return;
    const dx = event.clientX - dragOrigin.current.pointerX;
    const dy = event.clientY - dragOrigin.current.pointerY;
    if (Math.abs(dx) + Math.abs(dy) > 5) didDrag.current = true;
    if (!didDrag.current) return;

    const rect = event.currentTarget.getBoundingClientRect();
    const maxLeft = Math.max(8, window.innerWidth - rect.width - 8);
    const maxTop = Math.max(8, window.innerHeight - rect.height - 8);
    setPosition({
      left: Math.min(maxLeft, Math.max(8, dragOrigin.current.left + dx)),
      top: Math.min(maxTop, Math.max(8, dragOrigin.current.top + dy)),
    });
  }

  function handlePointerUp(event: React.PointerEvent<HTMLButtonElement>) {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    dragOrigin.current = null;
  }

  return (
    <motion.button
      type="button"
      onClick={() => {
        if (didDrag.current) {
          didDrag.current = false;
          return;
        }
        onClick();
      }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      aria-label="Open AMI AI assistant. Drag to move this assistant anywhere on screen."
      title="Drag to move AMI"
      style={position ? { left: position.left, top: position.top, right: "auto", bottom: "auto" } : undefined}
      whileHover={{ scale: 1.035 }}
      whileTap={{ scale: 0.97 }}
      className="fixed bottom-5 right-4 z-[80] flex touch-none cursor-grab select-none flex-col items-center justify-center gap-1.5 rounded-[28px] border border-white/10 bg-[#090909]/95 p-3 text-white shadow-[0_12px_45px_rgba(0,0,0,0.45)] backdrop-blur-xl transition-colors duration-300 hover:border-[#FFC400]/50 hover:shadow-[0_12px_45px_rgba(255,196,0,0.12)] active:cursor-grabbing focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC400] sm:bottom-7 sm:right-7 sm:flex-row sm:gap-3.5 sm:rounded-full sm:py-2 sm:pl-2 sm:pr-5">
      <span className="relative block h-12 w-12 shrink-0">
        <span className="absolute inset-0 rounded-full bg-[#FFC400]/20 blur-md" />
        <span className="relative block h-12 w-12 overflow-hidden rounded-full border border-[#FFC400]/50 bg-[#15110A]">
          <Image src="/ami.png" alt="AMI AI assistant" fill sizes="48px" className="object-cover" priority />
        </span>
        <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-[#090909] bg-emerald-400" />
        <span className="absolute -right-1 -top-1 grid h-5 w-5 place-items-center rounded-full border border-[#FFC400]/30 bg-[#17130A] text-[#FFC400] shadow-lg" aria-hidden="true">
          <Grip size={11} />
        </span>
      </span>
      <span className="flex flex-col items-center gap-0.5 sm:items-start">
        <span className="flex items-center gap-1"><span className="text-sm font-semibold tracking-tight sm:text-[15px]">AMI</span><Sparkles size={13} strokeWidth={2.2} className="text-[#FFC400]" /></span>
      </span>
      <span className="hidden h-8 w-px bg-white/10 sm:block" />
      <span className="flex flex-col items-center gap-0.5 sm:items-start">
        <span className="text-[11px] font-medium text-white/85 sm:text-xs">Ask anything</span>
        <span className="hidden text-[10px] text-white/40 sm:block">Drag to move · How can I help?</span>
      </span>
    </motion.button>
  );
}
