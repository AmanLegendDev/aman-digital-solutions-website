"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Cookie } from "lucide-react";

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
  const pathname = usePathname();
  const isClientBillPage = pathname.startsWith("/bill/");
  const [visible, setVisible] = useState(false);
  // Optional categories intentionally start unchecked for a first-time visitor.
  const [analytics, setAnalytics] = useState(false);
  const [advertising, setAdvertising] = useState(false);
  const [storageError, setStorageError] = useState(false);

  useEffect(() => {
    try {
      const stored = parseCookieConsent(
        window.localStorage.getItem(COOKIE_CONSENT_KEY)
      );

      if (stored) {
        setAnalytics(stored.analytics);
        setAdvertising(stored.advertising);
      }

      setVisible(enabled && !stored);
    } catch {
      setVisible(enabled);
    }

    const openSettings = () => {
      if (!enabled) return;

      try {
        const stored = parseCookieConsent(
          window.localStorage.getItem(COOKIE_CONSENT_KEY)
        );
        setAnalytics(stored?.analytics ?? false);
        setAdvertising(stored?.advertising ?? false);
      } catch {
        setAnalytics(false);
        setAdvertising(false);
      }

      setStorageError(false);
      setVisible(true);
    };

    window.addEventListener(COOKIE_SETTINGS_OPEN_EVENT, openSettings);
    return () => {
      window.removeEventListener(COOKIE_SETTINGS_OPEN_EVENT, openSettings);
    };
  }, [enabled]);

  // Keep the page behind the consent dialog stationary, including on iOS.
  useEffect(() => {
    if (!visible) return;

    const body = document.body;
    const scrollY = window.scrollY;
    const previousStyles = {
      position: body.style.position,
      top: body.style.top,
      width: body.style.width,
      overflow: body.style.overflow,
    };

    body.style.position = "fixed";
    body.style.top = `-${scrollY}px`;
    body.style.width = "100%";
    body.style.overflow = "hidden";

    return () => {
      body.style.position = previousStyles.position;
      body.style.top = previousStyles.top;
      body.style.width = previousStyles.width;
      body.style.overflow = previousStyles.overflow;
      window.scrollTo(0, scrollY);
    };
  }, [visible]);

  const saveConsent = (nextAnalytics: boolean, nextAdvertising: boolean) => {
    const nextConsent: CookieConsent = {
      version: 1,
      necessary: true,
      analytics: nextAnalytics,
      advertising: nextAdvertising,
    };

    try {
      window.localStorage.setItem(
        COOKIE_CONSENT_KEY,
        JSON.stringify(nextConsent)
      );

      // Confirm persistence before notifying any tracking consumer.
      const savedConsent = parseCookieConsent(
        window.localStorage.getItem(COOKIE_CONSENT_KEY)
      );

      if (
        !savedConsent ||
        savedConsent.analytics !== nextAnalytics ||
        savedConsent.advertising !== nextAdvertising
      ) {
        throw new Error("Cookie preferences could not be verified.");
      }

      setStorageError(false);
      setAnalytics(savedConsent.analytics);
      setAdvertising(savedConsent.advertising);
      setVisible(false);

      window.dispatchEvent(new Event(COOKIE_CONSENT_CHANGE_EVENT));
    } catch {
      // Keep the dialog open. Without persisted consent, optional tracking
      // consumers remain disabled.
      setStorageError(true);
      setVisible(true);
    }
  };

  if (!enabled || !visible || isClientBillPage) return null;

  return (
    <div className="fixed inset-0 z-[9999] flex items-end justify-center bg-black/65 p-2 backdrop-blur-sm sm:items-center sm:p-6">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="cookie-consent-title"
        aria-describedby="cookie-consent-message"
        className="mx-auto flex max-h-[min(88dvh,760px)] w-full max-w-5xl flex-col gap-4 overflow-y-auto overscroll-contain rounded-2xl border border-white/10 bg-[#07111B] p-4 shadow-[0_-20px_60px_rgba(0,0,0,0.45)] sm:gap-5 sm:p-6"
      >
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#FFD400]/15 bg-[#FFD400]/[0.06] sm:h-11 sm:w-11">
            <Cookie
              size={20}
              strokeWidth={1.7}
              className="text-[#FFD400]"
              aria-hidden="true"
            />
          </div>

          <div className="min-w-0 flex-1">
            <h2
              id="cookie-consent-title"
              className="mb-1 text-sm font-semibold text-white sm:text-base"
            >
              Your cookie choices
            </h2>
            <p
              id="cookie-consent-message"
              className="text-xs leading-5 text-white/60 sm:text-sm"
            >
              {message}
            </p>
          </div>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-3 sm:gap-3">
          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3 sm:p-4">
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm font-semibold text-white">Necessary</span>
              <span className="rounded-full border border-emerald-400/20 px-2 py-1 text-[10px] font-semibold text-emerald-300">
                Always on
              </span>
            </div>
            <p className="mt-2 text-xs leading-5 text-white/50">
              Required for essential website functionality and security.
            </p>
          </div>

          <label className="flex cursor-pointer items-start justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-3 transition-colors hover:border-[#FFD400]/25 sm:p-4">
            <span>
              <span className="block text-sm font-semibold text-white">
                Analytics
              </span>
              <span className="mt-2 block text-xs leading-5 text-white/50">
                Uses random first-party visitor and session IDs to measure page
                views and selected site interactions. Analytics records are
                kept for up to 180 days; form contents and contact details are
                excluded.
              </span>
            </span>
            <input
              type="checkbox"
              checked={analytics}
              onChange={(event) => setAnalytics(event.target.checked)}
              className="mt-1 h-4 w-4 shrink-0 cursor-pointer accent-[#FFD400] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFD400] focus-visible:ring-offset-2 focus-visible:ring-offset-[#07111B]"
            />
          </label>

          <label className="flex cursor-pointer items-start justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-3 transition-colors hover:border-[#FFD400]/25 sm:p-4">
            <span>
              <span className="block text-sm font-semibold text-white">
                Advertising
              </span>
              <span className="mt-2 block text-xs leading-5 text-white/50">
                Allows advertising technologies and related measurement.
              </span>
            </span>
            <input
              type="checkbox"
              checked={advertising}
              onChange={(event) => setAdvertising(event.target.checked)}
              className="mt-1 h-4 w-4 shrink-0 cursor-pointer accent-[#FFD400] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFD400] focus-visible:ring-offset-2 focus-visible:ring-offset-[#07111B]"
            />
          </label>
        </div>

        {storageError ? (
          <p role="alert" className="text-xs text-amber-300">
            Your preferences could not be saved in this browser. Optional
            analytics and advertising remain disabled. Please enable site
            storage and try again.
          </p>
        ) : null}

        <div className="grid grid-cols-1 gap-2 sm:flex sm:flex-wrap sm:justify-end">
          <button
            type="button"
            onClick={() => saveConsent(false, false)}
            className="order-3 w-full rounded-full border border-white/15 px-4 py-3 text-xs font-semibold text-white transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFD400] sm:order-1 sm:w-auto sm:py-2.5 sm:text-sm"
          >
            Reject optional
          </button>
          <button
            type="button"
            onClick={() => saveConsent(analytics, advertising)}
            className="order-2 w-full rounded-full border border-[#FFD400]/40 px-4 py-3 text-xs font-semibold text-[#FFD400] transition-colors hover:bg-[#FFD400]/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFD400] sm:w-auto sm:py-2.5 sm:text-sm"
          >
            Save preferences
          </button>
          <button
            type="button"
            onClick={() => saveConsent(true, true)}
            className="order-1 w-full rounded-full bg-[#FFD400] px-4 py-3 text-xs font-semibold text-black transition-colors hover:bg-[#ffe04d] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#07111B] sm:order-3 sm:w-auto sm:py-2.5 sm:text-sm"
          >
            Accept all
          </button>
        </div>
      </section>
    </div>
  );
}
