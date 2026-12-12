
"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";

import {
  COOKIE_CONSENT_CHANGE_EVENT,
  COOKIE_CONSENT_KEY,
  parseCookieConsent,
  type CookieConsent,
} from "@/lib/cookies/consent";

import { trackEvent } from "@/lib/analytics/track";

function isPublicPath(pathname: string) {
  return !(
    pathname === "/login" ||
    pathname.startsWith("/admin/") ||
    pathname === "/admin" ||
    pathname === "/google-reviews-test"
  );
}

function getClickLocation(anchor: HTMLAnchorElement) {
  if (anchor.closest("header")) return "header";
  if (anchor.closest("nav")) return "navigation";
  if (anchor.closest("footer")) return "footer";
  return "content";
}

function getSafeReferrer() {
  try {
    if (!document.referrer) return "";

    const referrer = new URL(document.referrer);

    return (referrer.origin + referrer.pathname).slice(0, 180);
  } catch {
    return "";
  }
}

function handleDocumentClick(event: MouseEvent) {
  if (!isPublicPath(window.location.pathname)) return;

  const target = event.target;

  if (!(target instanceof Element)) return;

  const anchor = target.closest("a");

  if (!(anchor instanceof HTMLAnchorElement)) return;

  const rawHref = anchor.getAttribute("href")?.trim();

  if (!rawHref || rawHref.startsWith("#")) return;

  const pagePath = window.location.pathname;
  const clickLocation = getClickLocation(anchor);

  const linkText = (anchor.textContent || "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80);

  if (/^tel:/i.test(rawHref)) {
    trackEvent("phone_click", {
      click_location: clickLocation,
      page_path: pagePath,
    });
    return;
  }

  if (/(wa\.me|api\.whatsapp\.com|whatsapp:\/\/)/i.test(rawHref)) {
    trackEvent("whatsapp_click", {
      click_location: clickLocation,
      page_path: pagePath,
    });
    return;
  }

  if (/^mailto:/i.test(rawHref)) {
    trackEvent("email_click", {
      click_location: clickLocation,
      page_path: pagePath,
    });
    return;
  }

  let destination: URL;

  try {
    destination = new URL(rawHref, window.location.href);
  } catch {
    return;
  }

  const destinationPath = destination.pathname.slice(0, 180);

  const serviceMatch = destinationPath.match(
    /^\/services\/([^/]+)\/?$/
  );

  if (
    destinationPath.replace(/\/+$/, "") === "/start-a-project"
  ) {
    trackEvent("start_project_click", {
      link_text: linkText,
      click_location: clickLocation,
      page_path: pagePath,
    });
  }

  if (serviceMatch) {
    trackEvent("service_card_click", {
      service_slug: serviceMatch[1],
      link_text: linkText,
      page_path: pagePath,
    });
  }

  if (
    anchor.hasAttribute("download") ||
    /\.(pdf|docx?|xlsx?|pptx?|zip)$/i.test(destination.pathname)
  ) {
    const extension =
      destination.pathname.split(".").pop()?.toLowerCase() || "file";

    trackEvent("file_download", {
      file_extension: extension,
      page_path: pagePath,
    });
  }

  if (destination.origin === window.location.origin) {
    if (destinationPath && destinationPath !== pagePath) {
      trackEvent("navigation_click", {
        link_text: linkText,
        destination_path: destinationPath,
        page_path: pagePath,
      });
    }

    return;
  }

  trackEvent("outbound_click", {
    outbound_domain: destination.hostname.toLowerCase(),
    page_path: pagePath,
  });
}

export default function AnalyticsTracker() {
  const pathname = usePathname();

  const [consent, setConsent] = useState<CookieConsent | null>(null);

  const lastTrackedPath = useRef<string | null>(null);

  // Read and listen for granular consent changes.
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

    window.addEventListener(
      COOKIE_CONSENT_CHANGE_EVENT,
      readConsent
    );

    return () => {
      window.removeEventListener(
        COOKIE_CONSENT_CHANGE_EVENT,
        readConsent
      );
    };
  }, []);

  // Register click tracking only while analytics consent is enabled.
  useEffect(() => {
    if (!consent?.analytics) return;

    document.addEventListener(
      "click",
      handleDocumentClick,
      true
    );

    return () => {
      document.removeEventListener(
        "click",
        handleDocumentClick,
        true
      );
    };
  }, [consent?.analytics]);

  // Track page views and content views on route changes.
  useEffect(() => {
    if (!consent?.analytics) {
      lastTrackedPath.current = null;
      return;
    }

    if (!pathname || !isPublicPath(pathname)) return;

    if (lastTrackedPath.current === pathname) return;

    lastTrackedPath.current = pathname;

    trackEvent("page_view", {
      page_path: pathname,
      page_location: window.location.origin + pathname,
      page_title: document.title,
      page_referrer: getSafeReferrer(),
    });

    const serviceMatch = pathname.match(
      /^\/services\/([^/]+)\/?$/
    );

    if (serviceMatch) {
      trackEvent("service_view", {
        service_slug: serviceMatch[1],
        page_path: pathname,
      });
    }

    const projectMatch = pathname.match(
      /^\/projects\/([^/]+)\/?$/
    );

    if (projectMatch) {
      trackEvent("project_view", {
        project_slug: projectMatch[1],
        page_path: pathname,
      });
    }

    const blogMatch = pathname.match(
      /^\/blog\/([^/]+)\/?$/
    );

    if (blogMatch) {
      trackEvent("blog_view", {
        blog_slug: blogMatch[1],
        page_path: pathname,
      });
    }
  }, [pathname, consent?.analytics]);

  // Track scroll milestones only with analytics consent.
  useEffect(() => {
    if (
      !consent?.analytics ||
      !pathname ||
      !isPublicPath(pathname)
    ) {
      return;
    }

    const milestones = [25, 50, 75, 90];

    const reported = new Set<number>();

    const handleScroll = () => {
      const scrollableHeight =
        document.documentElement.scrollHeight - window.innerHeight;

      if (scrollableHeight <= 0) return;

      const percent = Math.min(
        100,
        Math.round(
          (window.scrollY / scrollableHeight) * 100
        )
      );

      for (const milestone of milestones) {
        if (percent >= milestone && !reported.has(milestone)) {
          reported.add(milestone);

          trackEvent("scroll_depth", {
            percent_scrolled: milestone,
            page_path: pathname,
          });
        }
      }
    };

    window.addEventListener(
      "scroll",
      handleScroll,
      { passive: true }
    );

    handleScroll();

    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, [pathname, consent?.analytics]);

  return null;
}
