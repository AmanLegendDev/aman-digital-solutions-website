"use client";

import { useEffect, useState } from "react";
import {
  COOKIE_CONSENT_CHANGE_EVENT,
  COOKIE_CONSENT_KEY,
  COOKIE_SETTINGS_OPEN_EVENT,
  parseCookieConsent,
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
  const [storageError, setStorageError] = useState(false);

  useEffect(() => {
    const readSessionConsent = () => {
      try {
        return parseCookieConsent(
          window.sessionStorage.getItem(COOKIE_CONSENT_KEY)
        );
      } catch {
        return null;
      }
    };

    setVisible(enabled && !readSessionConsent());

    const openSettings = () => {
      if (!enabled) return;
      setStorageError(false);
      setVisible(true);
    };

    window.addEventListener(COOKIE_SETTINGS_OPEN_EVENT, openSettings);
    return () => {
      window.removeEventListener(COOKIE_SETTINGS_OPEN_EVENT, openSettings);
    };
  }, [enabled]);

  const saveConsent = (analytics: boolean) => {
    const nextConsent: CookieConsent = {
      version: 1,
      necessary: true,
      analytics,
      advertising: false,
    };

    try {
      window.sessionStorage.setItem(
        COOKIE_CONSENT_KEY,
        JSON.stringify(nextConsent)
      );

      const savedConsent = parseCookieConsent(
        window.sessionStorage.getItem(COOKIE_CONSENT_KEY)
      );

      if (
        !savedConsent ||
        savedConsent.analytics !== analytics ||
        savedConsent.advertising !== false
      ) {
        throw new Error("Cookie preferences could not be verified.");
      }

      setStorageError(false);
      setVisible(false);
      window.dispatchEvent(new Event(COOKIE_CONSENT_CHANGE_EVENT));
    } catch {
      setStorageError(true);
      setVisible(true);
    }
  };

  if (!enabled || !visible) return null;

  return (
    <aside
      role="region"
      aria-labelledby="cookie-consent-title"
      className="fixed bottom-3 left-3 right-3 z-[9999] mx-auto w-auto max-w-md rounded-xl border border-white/10 bg-[#07111B]/[0.98] p-3 shadow-[0_12px_40px_rgba(0,0,0,0.4)] backdrop-blur-xl sm:bottom-5 sm:left-5 sm:right-auto sm:p-4"
    >
      <div className="flex items-start gap-2.5">
        <span
          aria-hidden="true"
          className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[#FFD400]"
        />
        <div className="min-w-0">
          <h2
            id="cookie-consent-title"
            className="text-xs font-semibold text-white sm:text-sm"
          >
            We use analytics
          </h2>
          <p className="mt-1 text-[11px] leading-4 text-white/65 sm:text-xs sm:leading-5">
            {message}
          </p>
        </div>
      </div>

      {storageError ? (
        <p role="alert" className="mt-2 text-[11px] text-amber-300">
          Your choice could not be saved. Please allow session storage and try again.
        </p>
      ) : null}

      <div className="mt-3 flex justify-end gap-2">
        <button
          type="button"
          onClick={() => saveConsent(false)}
          className="rounded-lg border border-white/15 px-3 py-2 text-[11px] font-semibold text-white/80 transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFD400] sm:text-xs"
        >
          Reject
        </button>
        <button
          type="button"
          onClick={() => saveConsent(true)}
          className="rounded-lg bg-[#FFD400] px-3 py-2 text-[11px] font-semibold text-black transition-colors hover:bg-[#ffe04d] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#07111B] sm:text-xs"
        >
          Accept
        </button>
      </div>
    </aside>
  );
}
