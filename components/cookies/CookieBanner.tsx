"use client";

import { useEffect, useState } from "react";
import { Cookie } from "lucide-react";

import {
  COOKIE_CONSENT_CHANGE_EVENT,
  COOKIE_CONSENT_KEY,
  COOKIE_SETTINGS_OPEN_EVENT,
  isCookieConsent,
  type CookieConsent,
} from "@/lib/cookies/consent";

type CookieBannerProps = {
  message: string;
  enabled: boolean;
};

export default function CookieBanner({
  message,
  enabled,
}: CookieBannerProps) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      const storedConsent = window.localStorage.getItem(
        COOKIE_CONSENT_KEY
      );

      setVisible(enabled && !isCookieConsent(storedConsent));
    } catch {
      setVisible(enabled);
    }

    const openSettings = () => setVisible(true);

    window.addEventListener(
      COOKIE_SETTINGS_OPEN_EVENT,
      openSettings
    );

    return () => {
      window.removeEventListener(
        COOKIE_SETTINGS_OPEN_EVENT,
        openSettings
      );
    };
  }, [enabled]);

  const saveConsent = (consent: CookieConsent) => {
    try {
      window.localStorage.setItem(
        COOKIE_CONSENT_KEY,
        consent
      );
    } catch {
      // The choice still applies for this page session.
    }

    window.dispatchEvent(
      new CustomEvent<CookieConsent>(
        COOKIE_CONSENT_CHANGE_EVENT,
        { detail: consent }
      )
    );

    setVisible(false);
  };

  if (!visible) {
    return null;
  }

  return (
    <div
      role="region"
      aria-label="Cookie preferences"
      aria-describedby="cookie-consent-message"
      className="fixed inset-x-0 bottom-0 z-[9999] px-4 pb-4 sm:px-6"
    >
      <div className="mx-auto flex max-w-5xl flex-col gap-4 rounded-2xl border border-white/10 bg-[#07111B]/95 p-4 shadow-[0_-20px_60px_rgba(0,0,0,0.35)] backdrop-blur-xl sm:flex-row sm:items-center sm:p-5">
        <div className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#FFD400]/15 bg-[#FFD400]/[0.06] sm:flex">
          <Cookie
            size={20}
            strokeWidth={1.7}
            className="text-[#FFD400]"
            aria-hidden="true"
          />
        </div>

        <div className="min-w-0 flex-1">
          <p className="mb-1 text-sm font-semibold text-white">
            Your cookie choices
          </p>

          <p
            id="cookie-consent-message"
            className="text-xs leading-5 text-white/60 sm:text-sm"
          >
            {message}
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap gap-2">
          <button
            type="button"
            onClick={() => saveConsent("rejected")}
            className="rounded-full border border-white/15 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFD400] sm:text-sm"
          >
            Reject optional
          </button>

          <button
            type="button"
            onClick={() => saveConsent("accepted")}
            className="rounded-full bg-[#FFD400] px-4 py-2.5 text-xs font-semibold text-black transition-colors hover:bg-[#ffe04d] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#07111B] sm:text-sm"
          >
            Accept optional
          </button>
        </div>
      </div>
    </div>
  );
}
