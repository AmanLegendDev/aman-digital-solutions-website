"use client";

import Script from "next/script";
import { useEffect, useState } from "react";

import {
  COOKIE_CONSENT_CHANGE_EVENT,
  COOKIE_CONSENT_KEY,
  isCookieConsent,
  type CookieConsent,
} from "@/lib/cookies/consent";

type SiteAnalyticsProps = {
  googleAnalyticsId?: string;
  googleTagManagerId?: string;
  facebookPixelId?: string;
};

function validGoogleAnalyticsId(value?: string) {
  return Boolean(value && /^G-[A-Z0-9]+$/i.test(value));
}

function validGoogleTagManagerId(value?: string) {
  return Boolean(value && /^GTM-[A-Z0-9]+$/i.test(value));
}

function validMetaPixelId(value?: string) {
  return Boolean(value && /^\d+$/.test(value));
}

function getGoogleTagManagerScript(id: string) {
  return [
    "window.dataLayer = window.dataLayer || [];",
    "window.gtag = window.gtag || function(){window.dataLayer.push(arguments);};",
    "window.gtag('consent', 'default', {analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});",
    "window.gtag('consent', 'update', {analytics_storage:'granted',ad_storage:'granted',ad_user_data:'granted',ad_personalization:'granted'});",
    "(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer'," +
      JSON.stringify(id) +
      ");",
  ].join("\n");
}

function getGoogleAnalyticsScript(id: string) {
  return [
    "window.dataLayer = window.dataLayer || [];",
    "window.gtag = window.gtag || function(){window.dataLayer.push(arguments);};",
    "window.gtag('consent', 'default', {analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});",
    "window.gtag('consent', 'update', {analytics_storage:'granted',ad_storage:'granted',ad_user_data:'granted',ad_personalization:'granted'});",
    "window.gtag('js', new Date());",
    "window.gtag('config', " + JSON.stringify(id) + ", {anonymize_ip:true});",
    "var analyticsScript=document.createElement('script');",
    "analyticsScript.async=true;",
    "analyticsScript.src='https://www.googletagmanager.com/gtag/js?id='+encodeURIComponent(" +
      JSON.stringify(id) +
      ");",
    "document.head.appendChild(analyticsScript);",
  ].join("\n");
}

function getMetaPixelScript(id: string) {
  return [
    "!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s);}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');",
    "fbq('consent','grant');",
    "fbq('init'," + JSON.stringify(id) + ");",
    "fbq('track','PageView');",
  ].join("\n");
}

export default function SiteAnalytics({
  googleAnalyticsId,
  googleTagManagerId,
  facebookPixelId,
}: SiteAnalyticsProps) {
  const [consent, setConsent] = useState<CookieConsent | null>(null);

  useEffect(() => {
    try {
      const storedConsent = window.localStorage.getItem(
        COOKIE_CONSENT_KEY
      );

      setConsent(
        isCookieConsent(storedConsent) ? storedConsent : null
      );
    } catch {
      setConsent(null);
    }

    const handleConsentChange = (event: Event) => {
      const nextConsent = (event as CustomEvent<CookieConsent>).detail;
      if (isCookieConsent(nextConsent)) setConsent(nextConsent);
    };

    window.addEventListener(
      COOKIE_CONSENT_CHANGE_EVENT,
      handleConsentChange
    );

    return () => {
      window.removeEventListener(
        COOKIE_CONSENT_CHANGE_EVENT,
        handleConsentChange
      );
    };
  }, []);

  useEffect(() => {
    if (consent !== "accepted") return;

    const win = window as Window & {
      gtag?: (...args: unknown[]) => void;
      fbq?: (...args: unknown[]) => void;
    };

    // Re-grant consent when a visitor changes their choice after rejecting.
    win.gtag?.("consent", "update", {
      analytics_storage: "granted",
      ad_storage: "granted",
      ad_user_data: "granted",
      ad_personalization: "granted",
    });

    win.fbq?.("consent", "grant");
  }, [consent]);

  useEffect(() => {
    if (consent !== "rejected") return;

    const win = window as Window & {
      gtag?: (...args: unknown[]) => void;
      fbq?: (...args: unknown[]) => void;
    };

    win.gtag?.("consent", "update", {
      analytics_storage: "denied",
      ad_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied",
    });

    win.fbq?.("consent", "revoke");
  }, [consent]);

  // No optional provider is initialised before explicit acceptance.
  if (consent !== "accepted") return null;

  const gaId = validGoogleAnalyticsId(googleAnalyticsId)
    ? googleAnalyticsId!.trim()
    : undefined;
  const gtmId = validGoogleTagManagerId(googleTagManagerId)
    ? googleTagManagerId!.trim()
    : undefined;
  const pixelId = validMetaPixelId(facebookPixelId)
    ? facebookPixelId!.trim()
    : undefined;

  const shouldLoadDirectGA = Boolean(gaId) && !gtmId;

  return (
    <>
      {gtmId ? (
        <Script id="google-tag-manager" strategy="afterInteractive">
          {getGoogleTagManagerScript(gtmId)}
        </Script>
      ) : null}

      {shouldLoadDirectGA && gaId ? (
        <Script id="google-analytics" strategy="afterInteractive">
          {getGoogleAnalyticsScript(gaId)}
        </Script>
      ) : null}

      {pixelId ? (
        <Script id="facebook-pixel" strategy="afterInteractive">
          {getMetaPixelScript(pixelId)}
        </Script>
      ) : null}
    </>
  );
}
