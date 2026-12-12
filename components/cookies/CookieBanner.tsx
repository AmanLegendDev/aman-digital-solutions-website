"use client";

import { useEffect, useState } from "react";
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
  const [visible, setVisible] = useState(false);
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
      // Keep the banner open. No consent event means optional tracking
      // consumers remain disabled when browser storage is unavailable.
      setStorageError(true);
      setVisible(true);
    }
  };

  if (!enabled || !visible) return null;

  return (
    <div
      role="region"
      aria-label="Cookie preferences"
      aria-describedby="cookie-consent-message"
      className="fixed inset-x-0 bottom-0 z-[9999] px-4 pb-4 sm:px-6"
    >
      <div className="mx-auto flex max-w-5xl flex-col gap-5 rounded-2xl border border-white/10 bg-[#07111B] p-4 shadow-[0_-20px_60px_rgba(0,0,0,0.35)] backdrop-blur-xl sm:p-5">
        <div className="flex items-start gap-3">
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
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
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

          <label className="flex cursor-pointer items-start justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-3">
            <span>
              <span className="block text-sm font-semibold text-white">
                Analytics
              </span>
              <span className="mt-2 block text-xs leading-5 text-white/50">
                Uses random first-party visitor and session IDs to measure page views and selected site interactions. Analytics records are kept for up to 180 days; form contents and contact details are excluded.
              </span>
            </span>
            <input
              type="checkbox"
              checked={analytics}
              onChange={(event) => setAnalytics(event.target.checked)}
              className="mt-1 h-4 w-4 shrink-0 cursor-pointer accent-[#FFD400]"
            />
          </label>

          <label className="flex cursor-pointer items-start justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-3">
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
              className="mt-1 h-4 w-4 shrink-0 cursor-pointer accent-[#FFD400]"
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

        <div className="flex flex-wrap justify-end gap-2">
          <button
            type="button"
            onClick={() => saveConsent(false, false)}
            className="rounded-full border border-white/15 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFD400] sm:text-sm"
          >
            Reject optional
          </button>
          <button
            type="button"
            onClick={() => saveConsent(analytics, advertising)}
            className="rounded-full border border-[#FFD400]/40 px-4 py-2.5 text-xs font-semibold text-[#FFD400] transition-colors hover:bg-[#FFD400]/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FFD400] sm:text-sm"
          >
            Save preferences
          </button>
          <button
            type="button"
            onClick={() => saveConsent(true, true)}
            className="rounded-full bg-[#FFD400] px-4 py-2.5 text-xs font-semibold text-black transition-colors hover:bg-[#ffe04d] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#07111B] sm:text-sm"
          >
            Accept all
          </button>
        </div>
      </div>
    </div>
  );
}
