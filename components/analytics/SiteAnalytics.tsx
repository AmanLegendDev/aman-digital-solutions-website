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
        <>
          <Script id="google-consent-default" strategy="beforeInteractive">
            {\`
              window.dataLayer = window.dataLayer || [];
              window.gtag = window.gtag || function(){window.dataLayer.push(arguments);};
              window.gtag('consent', 'default', {
                analytics_storage: 'denied',
                ad_storage: 'denied',
                ad_user_data: 'denied',
                ad_personalization: 'denied'
              });
              window.gtag('consent', 'update', {
                analytics_storage: 'granted',
                ad_storage: 'granted',
                ad_user_data: 'granted',
                ad_personalization: 'granted'
              });
            \`}
          </Script>
          <Script id="google-tag-manager" strategy="afterInteractive">
            {\`
              (function(w,d,s,l,i){
                w[l]=w[l]||[];
                w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});
                var f=d.getElementsByTagName(s)[0],
                    j=d.createElement(s),
                    dl=l!='dataLayer'?'&l='+l:'';
                j.async=true;
                j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;
                f.parentNode.insertBefore(j,f);
              })(window,document,'script','dataLayer','\${gtmId}');
            \`}
          </Script>
        </>
      ) : null}

      {shouldLoadDirectGA && gaId ? (
        <>
          <Script
            src={"https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(gaId)}
            strategy="afterInteractive"
          />
          <Script id="google-analytics" strategy="afterInteractive">
            {\`
              window.dataLayer = window.dataLayer || [];
              window.gtag = window.gtag || function(){window.dataLayer.push(arguments);};
              window.gtag('consent', 'default', {
                analytics_storage: 'denied',
                ad_storage: 'denied',
                ad_user_data: 'denied',
                ad_personalization: 'denied'
              });
              window.gtag('consent', 'update', {
                analytics_storage: 'granted',
                ad_storage: 'granted',
                ad_user_data: 'granted',
                ad_personalization: 'granted'
              });
              window.gtag('js', new Date());
              window.gtag('config', '\${gaId}', { anonymize_ip: true });
            \`}
          </Script>
        </>
      ) : null}

      {pixelId ? (
        <Script id="facebook-pixel" strategy="afterInteractive">
          {\`
            !function(f,b,e,v,n,t,s){
              if(f.fbq)return;
              n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};
              if(!f._fbq)f._fbq=n;
              n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];
              t=b.createElement(e);t.async=!0;t.src=v;
              s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s);
            }(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
            fbq('consent','grant');
            fbq('init','\${pixelId}');
            fbq('track','PageView');
          \`}
        </Script>
      ) : null}
    </>
  );
}
