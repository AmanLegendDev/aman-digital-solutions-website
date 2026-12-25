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

import { safeAnalyticsPath, safeAnalyticsReferrer } from "@/lib/analytics/privacy";

const isPublicPath = safeAnalyticsPath;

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
    return safeAnalyticsReferrer(referrer.href) || "";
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
  const serviceMatch = destinationPath.match(/^\/services\/([^/]+)\/?$/);

  if (destinationPath.replace(/\/+$/, "") === "/start-a-project") {
    trackEvent("start_project_click", {
      click_location: clickLocation,
      page_path: pagePath,
    });
  }

  if (serviceMatch) {
    trackEvent("service_card_click", {
      service_slug: serviceMatch[1],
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
    if (safeAnalyticsPath(destinationPath) && destinationPath !== pagePath) {
      trackEvent("navigation_click", {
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

  useEffect(() => {
    const readConsent = () => {
      try {
        const savedConsent = parseCookieConsent(
          window.localStorage.getItem(COOKIE_CONSENT_KEY)
        );
        setConsent(savedConsent);

        if (!savedConsent?.analytics) {
          window.localStorage.removeItem("ads-analytics-visitor-id");
          window.sessionStorage.removeItem("ads-analytics-session-id");
          window.sessionStorage.removeItem("ads-analytics-session-activity");
          window.sessionStorage.removeItem("ads-analytics-session-utm");
        }
      } catch {
        setConsent(null);
      }
    };

    readConsent();
    window.addEventListener(COOKIE_CONSENT_CHANGE_EVENT, readConsent);

    return () => {
      window.removeEventListener(COOKIE_CONSENT_CHANGE_EVENT, readConsent);
    };
  }, []);

  useEffect(() => {
    if (!consent?.analytics) return;

    document.addEventListener("click", handleDocumentClick, true);
    return () => {
      document.removeEventListener("click", handleDocumentClick, true);
    };
  }, [consent?.analytics]);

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

    const serviceMatch = pathname.match(/^\/services\/([^/]+)\/?$/);
    if (serviceMatch) {
      trackEvent("service_view", {
        service_slug: serviceMatch[1],
        page_path: pathname,
      });
    }

    const projectMatch = pathname.match(/^\/projects\/([^/]+)\/?$/);
    if (projectMatch) {
      trackEvent("project_view", {
        project_slug: projectMatch[1],
        page_path: pathname,
      });
    }

    const blogMatch = pathname.match(/^\/blog\/([^/]+)\/?$/);
    if (blogMatch) {
      trackEvent("blog_view", {
        blog_slug: blogMatch[1],
        page_path: pathname,
      });
    }
  }, [pathname, consent?.analytics]);

  useEffect(() => {
    if (!consent?.analytics || !pathname || !isPublicPath(pathname)) {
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
        Math.round((window.scrollY / scrollableHeight) * 100)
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

    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();

    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, [pathname, consent?.analytics]);


  useEffect(() => {
    if (!consent?.analytics || !pathname || !isPublicPath(pathname)) return;

    // Approximate active tab time: count visible time while a page has had
    // activity recently. This is not a claim that a person was continuously attentive.
    let accumulatedMs = 0;
    let lastTickAt = Date.now();
    let lastInteractionAt = Date.now();
    let flushed = false;

    const tick = () => {
      const now = Date.now();
      const elapsed = Math.max(0, Math.min(15000, now - lastTickAt));
      if (!document.hidden && now - lastInteractionAt <= 30000) {
        accumulatedMs += elapsed;
      }
      lastTickAt = now;
    };

    const handleActivity = () => {
      lastInteractionAt = Date.now();
    };

    const flush = () => {
      if (flushed) return;
      tick();
      const activeSeconds = Math.floor(accumulatedMs / 1000);
      if (activeSeconds >= 5) {
        trackEvent("page_engagement", {
          active_seconds: activeSeconds,
          page_path: pathname,
        });
      }
      accumulatedMs = 0;
      flushed = true;
    };

    const handleVisibility = () => {
      if (document.hidden) {
        flush();
      } else {
        flushed = false;
        lastTickAt = Date.now();
        lastInteractionAt = Date.now();
      }
    };

    const interval = window.setInterval(tick, 5000);
    const activityEvents = ["pointerdown", "keydown", "touchstart", "scroll"] as const;
    for (const eventName of activityEvents) {
      window.addEventListener(eventName, handleActivity, { passive: true });
    }
    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("pagehide", flush);

    return () => {
      window.clearInterval(interval);
      for (const eventName of activityEvents) {
        window.removeEventListener(eventName, handleActivity);
      }
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("pagehide", flush);
      flush();
    };
  }, [pathname, consent?.analytics]);

  return null;
}
