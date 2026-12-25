import { safeAnalyticsPath, safeAnalyticsReferrer } from "./privacy";
import {
  COOKIE_CONSENT_KEY,
  parseCookieConsent,
} from "../cookies/consent";

export const ANALYTICS_EVENTS = [
  "page_view",
  "service_view",
  "project_view",
  "blog_view",
  "start_project_click",
  "project_request_submitted",
  "service_card_click",
  "phone_click",
  "whatsapp_click",
  "email_click",
  "ami_open",
  "ami_close",
  "ami_message_sent",
  "ami_action_click",
  "contact_enquiry_submitted",
  "navigation_click",
  "outbound_click",
  "file_download",
  "scroll_depth",
  "page_engagement",
  "offer_impression",
  "offer_preview_open",
  "offer_dismiss",
  "offer_reopen",
  "offer_accept",
] as const;

export type AnalyticsEventName = (typeof ANALYTICS_EVENTS)[number];

type AnalyticsValue = string | number | boolean;
type AnalyticsParams = Record<string, AnalyticsValue | undefined>;

type AnalyticsEvent = {
  event: AnalyticsEventName;
  [key: string]: AnalyticsValue;
};

const ALLOWED_PARAMETERS: Record<AnalyticsEventName, readonly string[]> = {
  page_view: ["page_path", "page_location", "page_title", "page_referrer"],
  service_view: ["service_slug", "page_path"],
  project_view: ["project_slug", "page_path"],
  blog_view: ["blog_slug", "page_path"],
  start_project_click: ["click_location", "page_path"],
  project_request_submitted: ["form_type", "page_path", "offer_claimed", "offer_requested"],
  service_card_click: ["service_slug", "page_path"],
  phone_click: ["click_location", "page_path"],
  whatsapp_click: ["click_location", "page_path"],
  email_click: ["click_location", "page_path"],
  ami_open: ["page_path"],
  ami_close: ["page_path"],
  ami_message_sent: [
    "message_length_bucket",
    "conversation_message_count",
    "page_path",
  ],
  ami_action_click: ["action_type", "action_label", "page_path"],
  contact_enquiry_submitted: ["form_type", "page_path"],
  navigation_click: ["destination_path", "page_path"],
  outbound_click: ["outbound_domain", "page_path"],
  file_download: ["file_extension", "page_path"],
  scroll_depth: ["percent_scrolled", "page_path"],
  page_engagement: ["active_seconds", "page_path"],
  offer_impression: ["offer_slug", "placement"],
  offer_preview_open: ["offer_slug", "placement"],
  offer_dismiss: ["offer_slug", "placement"],
  offer_reopen: ["offer_slug", "placement"],
  offer_accept: ["offer_slug", "placement"],
};

/**
 * Build a small, allow-listed dataLayer event.
 * Never forward message text, names, emails, phone numbers or form values.
 */
export function buildAnalyticsEvent(
  eventName: AnalyticsEventName,
  params: AnalyticsParams = {}
): AnalyticsEvent {
  const event: AnalyticsEvent = { event: eventName };

  for (const key of ALLOWED_PARAMETERS[eventName]) {
    const value = params[key];

    if (typeof value === "string") {
      let safeValue = value.trim().slice(0, 100);
      if (key === "page_path" || key === "destination_path") safeValue = safeAnalyticsPath(value) || "";
      if (key === "page_referrer") safeValue = safeAnalyticsReferrer(value) || "";
      if (key === "page_location") {
        try {
          const url = new URL(value);
          const path = safeAnalyticsPath(url.pathname);
          safeValue = path && safeAnalyticsReferrer(value) ? url.origin + path : "";
        } catch { safeValue = ""; }
      }
      if (safeValue) event[key] = safeValue;
      continue;
    }

    if (typeof value === "number" && Number.isFinite(value)) {
      event[key] = value;
      continue;
    }

    if (typeof value === "boolean") {
      event[key] = value;
    }
  }

  return event;
}

const VISITOR_ID_KEY = "ads-analytics-visitor-id";
const SESSION_ID_KEY = "ads-analytics-session-id";
const SESSION_ACTIVITY_KEY = "ads-analytics-session-activity";
const SESSION_TIMEOUT_MS = 30 * 60 * 1000;

function createAnalyticsId() {
  return window.crypto.randomUUID();
}

function sendFirstPartyEvent(
  eventName: AnalyticsEventName,
  params: AnalyticsParams
) {
  // This function is called only after persisted analytics consent is verified.
  const storedVisitorId = window.localStorage.getItem(VISITOR_ID_KEY);
  const visitorId = storedVisitorId || createAnalyticsId();
  if (!storedVisitorId) window.localStorage.setItem(VISITOR_ID_KEY, visitorId);

  const now = Date.now();
  const storedSessionId = window.sessionStorage.getItem(SESSION_ID_KEY);
  const lastActivity = Number(window.sessionStorage.getItem(SESSION_ACTIVITY_KEY) || 0);
  const sessionId =
    storedSessionId && Number.isFinite(lastActivity) && now - lastActivity < SESSION_TIMEOUT_MS
      ? storedSessionId
      : createAnalyticsId();

  window.sessionStorage.setItem(SESSION_ID_KEY, sessionId);
  window.sessionStorage.setItem(SESSION_ACTIVITY_KEY, String(now));

  const pagePath = typeof params.page_path === "string"
    ? params.page_path.split(/[?#]/, 1)[0].slice(0, 180)
    : window.location.pathname.slice(0, 180);

  const properties: Record<string, string | number | boolean> = {};
  const safeEvent = buildAnalyticsEvent(eventName, params);
  for (const [key, value] of Object.entries(safeEvent)) {
    if (key === "event" || key === "page_path" || key === "page_location" ||
      key === "page_referrer" || key === "page_title") continue;
    if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
      properties[key] = value;
    }
  }

  const search = new URLSearchParams(window.location.search);
  const currentUtm = {
    source: search.get("utm_source")?.slice(0, 100) || undefined,
    medium: search.get("utm_medium")?.slice(0, 100) || undefined,
    campaign: search.get("utm_campaign")?.slice(0, 100) || undefined,
    term: search.get("utm_term")?.slice(0, 100) || undefined,
    content: search.get("utm_content")?.slice(0, 100) || undefined,
  };

  // Preserve first-touch attribution within the consenting analytics session.
  const utmKey = "ads-analytics-session-utm";
  if (sessionId !== storedSessionId) window.sessionStorage.removeItem(utmKey);
  const savedUtm = window.sessionStorage.getItem(utmKey);
  const utm = savedUtm ? JSON.parse(savedUtm) as typeof currentUtm : currentUtm;
  if (!savedUtm && Object.values(utm).some(Boolean)) {
    window.sessionStorage.setItem(utmKey, JSON.stringify(utm));
  }

  const payload = {
    eventId: createAnalyticsId(),
    visitorId,
    sessionId,
    eventName,
    pagePath: pagePath.startsWith("/") ? pagePath : "/",
    referrer: safeAnalyticsReferrer(document.referrer),
    utm: Object.values(utm).some(Boolean) ? utm : undefined,
    properties: Object.keys(properties).length ? properties : undefined,
  };

  void fetch("/api/analytics/events", {
    method: "POST",
    credentials: "same-origin",
    mode: "same-origin",
    keepalive: true,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  }).catch(() => undefined);
}

/**
 * Push an event to GTM only when analytics consent is explicitly enabled.
 * Advertising consent remains independent from analytics consent.
 */
export function trackEvent(
  eventName: AnalyticsEventName,
  params: AnalyticsParams = {}
): boolean {
  if (typeof window === "undefined" || !safeAnalyticsPath(window.location.pathname)) return false;
  if (typeof params.page_path === "string" && !safeAnalyticsPath(params.page_path)) return false;
  if (typeof params.destination_path === "string" && !safeAnalyticsPath(params.destination_path)) return false;

  try {
    const consent = parseCookieConsent(
      window.localStorage.getItem(COOKIE_CONSENT_KEY)
    );
    if (!consent?.analytics) return false;

    const target = window as Window & {
      dataLayer?: Array<unknown>;
      gtag?: (...args: unknown[]) => void;
      __ADS_ANALYTICS_CONSENT_DEFAULT_QUEUED?: boolean;
      __ADS_DIRECT_GA_MODE?: boolean;
      __ADS_DIRECT_GA_READY?: boolean;
      __ADS_PENDING_GA_EVENTS?: AnalyticsEvent[];
    };

    target.dataLayer = target.dataLayer || [];
    target.gtag =
      target.gtag ||
      function gtag() {
        target.dataLayer?.push(arguments);
      };

    if (!target.__ADS_ANALYTICS_CONSENT_DEFAULT_QUEUED) {
      target.gtag("consent", "default", {
        analytics_storage: "denied",
        ad_storage: "denied",
        ad_user_data: "denied",
        ad_personalization: "denied",
      });
      target.__ADS_ANALYTICS_CONSENT_DEFAULT_QUEUED = true;
    }

    target.gtag("consent", "update", {
      analytics_storage: "granted",
      ad_storage: consent.advertising ? "granted" : "denied",
      ad_user_data: consent.advertising ? "granted" : "denied",
      ad_personalization: consent.advertising ? "granted" : "denied",
    });

    const analyticsEvent = buildAnalyticsEvent(eventName, params);
    if (target.__ADS_DIRECT_GA_MODE) {
      // Direct gtag.js does not dispatch GTM-style dataLayer event objects.
      // Hold initial events until the direct Google tag has been configured.
      if (target.__ADS_DIRECT_GA_READY) {
        const { event, ...dimensions } = analyticsEvent;
        target.gtag("event", event, dimensions);
      } else {
        target.__ADS_PENDING_GA_EVENTS ??= [];
        if (target.__ADS_PENDING_GA_EVENTS.length < 100) target.__ADS_PENDING_GA_EVENTS.push(analyticsEvent);
      }
    } else {
      target.dataLayer.push(analyticsEvent);
    }
    sendFirstPartyEvent(eventName, params);
    return true;
  } catch {
    // Storage unavailable or invalid: fail closed and do not track.
    return false;
  }
}
