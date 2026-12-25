"use client";

import Script from "next/script";
import { usePathname } from "next/navigation";
import { safeAnalyticsPath } from "@/lib/analytics/privacy";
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

function getGoogleTagManagerScript(id: string, consent: CookieConsent) {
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
    "window.__ADS_DIRECT_GA_READY = true;",
    "var pendingEvents=window.__ADS_PENDING_GA_EVENTS || []; window.__ADS_PENDING_GA_EVENTS=[];",
    "try { var selected=JSON.parse(window.localStorage.getItem('ads-cookie-consent')||'null'); if(selected && selected.version===1 && selected.necessary===true && selected.analytics===true && window.__ADS_DIRECT_GA_MODE) { pendingEvents.forEach(function(item){var params=Object.assign({},item); delete params.event; window.gtag('event',item.event,params);}); } } catch (_) {}",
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
    "try {",
    "var savedConsent = JSON.parse(window.localStorage.getItem('ads-cookie-consent') || 'null');",
    "if (savedConsent && savedConsent.version === 1 && savedConsent.necessary === true && savedConsent.advertising === true) {",
    "if (!window.__ADS_META_PIXEL_INITIALIZED) {",
    "!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s);}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');",
    "fbq('init'," + JSON.stringify(id) + ");",
    "fbq('track','PageView');",
    "window.__ADS_META_PIXEL_INITIALIZED = true;",
    "}",
    "fbq('consent','grant');",
    "} else if (window.fbq) {",
    "fbq('consent','revoke');",
    "}",
    "} catch (_) { if (window.fbq) fbq('consent','revoke'); }",
  ].join("\n");
}

export default function SiteAnalytics({
  googleAnalyticsId,
  googleTagManagerId,
  facebookPixelId,
}: SiteAnalyticsProps) {
  const pathname = usePathname();
  const publicPage = Boolean(pathname && safeAnalyticsPath(pathname));
  const [consent, setConsent] = useState<CookieConsent | null>(null);
  const directGA = validGoogleAnalyticsId(googleAnalyticsId) && !validGoogleTagManagerId(googleTagManagerId);

  useEffect(() => {
    const target = window as Window & { __ADS_DIRECT_GA_MODE?: boolean };
    target.__ADS_DIRECT_GA_MODE = publicPage && directGA;
  }, [publicPage, directGA]);

  useEffect(() => {
    // Crossing the private billing boundary must load a fresh document. A
    // soft Next.js navigation could retain third-party scripts from marketing
    // pages; a full load applies the billing page's own enforced CSP.
    const privatePath = (path: string) => /^\/bill(?:\/|$)/i.test(path);
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const anchor = event.target instanceof Element ? event.target.closest("a[href]") : null;
      if (!(anchor instanceof HTMLAnchorElement) || anchor.hasAttribute("download") || (anchor.target && anchor.target !== "_self")) return;
      try {
        const url = new URL(anchor.href, window.location.href);
        if (url.origin !== window.location.origin || privatePath(url.pathname) === privatePath(window.location.pathname)) return;
        event.preventDefault();
        event.stopPropagation();
        window.location.assign(url.href);
      } catch {
        // Leave malformed/non-web destinations to the browser.
      }
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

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

    // The event is only a notification. Saved, validated storage is the
    // source of truth; never trust event.detail as proof of consent.
    window.addEventListener(COOKIE_CONSENT_CHANGE_EVENT, readConsent);

    return () => {
      window.removeEventListener(COOKIE_CONSENT_CHANGE_EVENT, readConsent);
    };
  }, []);

  useEffect(() => {
    const win = window as Window & {
      gtag?: (...args: unknown[]) => void;
      fbq?: (...args: unknown[]) => void;
      __ADS_PENDING_GA_EVENTS?: unknown[];
    };

    if (!publicPage || !consent?.analytics) win.__ADS_PENDING_GA_EVENTS = [];
    win.gtag?.("consent", "update", {
      analytics_storage: publicPage && consent?.analytics ? "granted" : "denied",
      ad_storage: publicPage && consent?.advertising ? "granted" : "denied",
      ad_user_data: publicPage && consent?.advertising ? "granted" : "denied",
      ad_personalization: publicPage && consent?.advertising ? "granted" : "denied",
    });

    // Meta Pixel is controlled only by advertising consent. The global
    // pixel may remain loaded after revocation, but must stop tracking.
    if (publicPage && consent?.advertising) {
      win.fbq?.("consent", "grant");
    } else {
      win.fbq?.("consent", "revoke");
    }
  }, [consent, publicPage]);

  const gaId = validGoogleAnalyticsId(googleAnalyticsId)
    ? googleAnalyticsId!.trim()
    : undefined;
  const gtmId = validGoogleTagManagerId(googleTagManagerId)
    ? googleTagManagerId!.trim()
    : undefined;
  const pixelId = validMetaPixelId(facebookPixelId)
    ? facebookPixelId!.trim()
    : undefined;

  if (!consent || !publicPage) return null;

  const hasOptionalConsent = consent.analytics || consent.advertising;
  const shouldLoadDirectGA = Boolean(gaId) && !gtmId && consent.analytics;

  return (
    <>
      {gtmId && hasOptionalConsent ? (
        <Script id="google-tag-manager" strategy="afterInteractive">
          {getGoogleTagManagerScript(gtmId, consent)}
        </Script>
      ) : null}

      {shouldLoadDirectGA && gaId ? (
        <Script id="google-analytics" strategy="afterInteractive">
          {getGoogleAnalyticsScript(gaId)}
        </Script>
      ) : null}

      {pixelId && consent.advertising ? (
        <Script id="facebook-pixel" strategy="afterInteractive">
          {getMetaPixelScript(pixelId)}
        </Script>
      ) : null}
    </>
  );
}
