
"use client";

import Script from "next/script";
import { useEffect, useState } from "react";

import {
  COOKIE_CONSENT_CHANGE_EVENT,
  COOKIE_CONSENT_KEY,
  parseCookieConsent,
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

function getGoogleTagManagerScript(
  id: string,
  consent: CookieConsent
) {
  const analytics = consent.analytics ? "granted" : "denied";
  const advertising = consent.advertising ? "granted" : "denied";

  return [
    "window.dataLayer = window.dataLayer || [];",
    "window.gtag = window.gtag || function(){window.dataLayer.push(arguments);};",
    "window.gtag('consent', 'default', {analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});",
    `window.gtag('consent', 'update', {analytics_storage:'${analytics}',ad_storage:'${advertising}',ad_user_data:'${advertising}',ad_personalization:'${advertising}'});`,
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
    "window.gtag('consent', 'update', {analytics_storage:'granted',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});",
    "window.gtag('js', new Date());",
    "window.gtag('config', " +
      JSON.stringify(id) +
      ", {anonymize_ip:true,send_page_view:false});",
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
    const readConsent = () => {
      try {
        setConsent(
          parseCookieConsent(
            window.localStorage.getItem(COOKIE_CONSENT_KEY)
          )
        );
      } catch {
        setConsent(null);
      }
    };

    readConsent();

    const handleConsentChange = (event: Event) => {
      const nextConsent = (
        event as CustomEvent<CookieConsent>
      ).detail;

      if (
        nextConsent &&
        typeof nextConsent.analytics === "boolean" &&
        typeof nextConsent.advertising === "boolean"
      ) {
        setConsent(nextConsent);
      } else {
        readConsent();
      }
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
    if (!consent) return;

    const win = window as Window & {
      gtag?: (...args: unknown[]) => void;
      fbq?: (...args: unknown[]) => void;
    };

    // Google Consent Mode: analytics and advertising are independent.
    win.gtag?.("consent", "update", {
      analytics_storage: consent.analytics ? "granted" : "denied",
      ad_storage: consent.advertising ? "granted" : "denied",
      ad_user_data: consent.advertising ? "granted" : "denied",
      ad_personalization: consent.advertising ? "granted" : "denied",
    });

    // Meta Pixel is controlled only by advertising consent.
    if (consent.advertising) {
      win.fbq?.("consent", "grant");
    } else {
      win.fbq?.("consent", "revoke");
    }
  }, [consent]);

  const gaId = validGoogleAnalyticsId(googleAnalyticsId)
    ? googleAnalyticsId!.trim()
    : undefined;

  const gtmId = validGoogleTagManagerId(googleTagManagerId)
    ? googleTagManagerId!.trim()
    : undefined;

  const pixelId = validMetaPixelId(facebookPixelId)
    ? facebookPixelId!.trim()
    : undefined;

  if (!consent) return null;

  const hasOptionalConsent =
    consent.analytics || consent.advertising;

  const shouldLoadDirectGA =
    Boolean(gaId) && !gtmId && consent.analytics;

  return (
    <>
      {gtmId && hasOptionalConsent ? (
        <Script
          id="google-tag-manager"
          strategy="afterInteractive"
        >
          {getGoogleTagManagerScript(gtmId, consent)}
        </Script>
      ) : null}

      {shouldLoadDirectGA && gaId ? (
        <Script
          id="google-analytics"
          strategy="afterInteractive"
        >
          {getGoogleAnalyticsScript(gaId)}
        </Script>
      ) : null}

      {pixelId && consent.advertising ? (
        <Script
          id="facebook-pixel"
          strategy="afterInteractive"
        >
          {getMetaPixelScript(pixelId)}
        </Script>
      ) : null}
    </>
  );
}
