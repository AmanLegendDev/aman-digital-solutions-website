"use client";

import { useEffect, useState } from "react";
import { X, ExternalLink } from "lucide-react";

export default function PaymentQrViewer({ src }: { src: string }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    <>
      <div className="shrink-0 rounded-xl border border-slate-200 bg-white p-3 text-center">
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open UPI QR code in full-screen preview"
          className="block cursor-zoom-in rounded-lg focus:outline-none focus:ring-2 focus:ring-[#176B87] focus:ring-offset-2"
        >
          <img src={src} alt="UPI payment QR code" className="h-40 w-40 object-contain" />
        </button>
        <p className="mt-2 text-[9px] font-semibold uppercase tracking-wide text-slate-500">Scan to pay</p>
        <a
          href={src}
          target="_blank"
          rel="noreferrer"
          className="print:hidden mt-2 inline-flex items-center gap-1 text-[10px] font-semibold text-[#176B87] underline underline-offset-2"
        >
          View full size <ExternalLink size={11} />
        </a>
      </div>

      {open && (
        <div
          className="no-print fixed inset-0 z-[200] flex items-center justify-center bg-black/95 p-4 sm:p-8"
          role="dialog"
          aria-modal="true"
          aria-label="Full-screen UPI QR code"
          onClick={() => setOpen(false)}
        >
          <button
            type="button"
            aria-label="Close QR preview"
            onClick={() => setOpen(false)}
            className="absolute right-4 top-4 rounded-full bg-white/10 p-3 text-white transition hover:bg-white/20"
          >
            <X size={22} />
          </button>
          <div className="flex max-h-full max-w-full flex-col items-center gap-4" onClick={(event) => event.stopPropagation()}>
            <div className="rounded-2xl bg-white p-3 shadow-2xl sm:p-5">
              <img src={src} alt="UPI payment QR code, full size" className="max-h-[76vh] max-w-[min(86vw,640px)] object-contain" />
            </div>
            <a href={src} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-sm font-semibold text-white underline underline-offset-4">
              Open original image <ExternalLink size={14} />
            </a>
          </div>
        </div>
      )}
    </>
  );
}
