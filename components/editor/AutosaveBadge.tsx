"use client";

import { Info } from "lucide-react";

export default function AutosaveBadge() {
  return (
    <div
      role="status"
      className="inline-flex items-center gap-2 rounded-xl border border-[#FFC400]/20 bg-[#FFC400]/[0.06] px-4 py-2 text-sm font-medium text-[#E7C65A]"
    >
      <Info size={15} aria-hidden="true" />
      Save changes using the form button
    </div>
  );
}
