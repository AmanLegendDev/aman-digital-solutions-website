"use client";

import { Settings2 } from "lucide-react";
import { COOKIE_SETTINGS_OPEN_EVENT } from "@/lib/cookies/consent";

export default function CookieSettingsButton() {
  return (
    <button
      type="button"
      onClick={() => {
        window.dispatchEvent(
          new Event(COOKIE_SETTINGS_OPEN_EVENT)
        );
      }}
      className="mt-4 inline-flex items-center gap-2 rounded-full border border-[#FFC400]/25 px-4 py-2.5 text-sm font-medium text-[#FFC400] transition-colors hover:bg-[#FFC400]/[0.08] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFC400] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0A0A0A]"
    >
      <Settings2 size={16} aria-hidden="true" />
      Review cookie choices
    </button>
  );
}
